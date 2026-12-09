;; Bulk clean-up from the "Resources on the Knowledge Hub" spreadsheet, then a LEAP pull.
;; See scripts/clean-up-list.md for how to run it locally and against production.
;;
;;   lein run -m clojure.main scripts/clean_up_list.clj <spreadsheet.xlsx> [--apply]
;;
;; Without --apply nothing is written: it only prints the plan.
(ns clean-up-list
  (:require
   [clojure.java.jdbc :as jdbc]
   [clojure.string :as str]
   [clojure.xml :as xml]
   [duct.logger]
   [gpml.handler.detail]
   [gpml.handler.resource.permission :as h.r.permission]
   [gpml.scheduler.leap-api-policy-importer]
   [gpml.service.topic.translation :as svc.topic.translation])
  (:import
   (com.zaxxer.hikari HikariDataSource)
   (java.io InputStream)
   (java.time LocalDateTime)
   (java.time.format DateTimeFormatter)
   (java.util.zip ZipFile)
   (javax.xml.parsers SAXParserFactory)
   (org.xml.sax.helpers DefaultHandler)))

;;; Output

(defn- say [& parts]
  (println (str (.format (LocalDateTime/now) (DateTimeFormatter/ofPattern "HH:mm:ss"))
                " " (str/join " " parts)))
  (flush))

(def ^:private importer-events (atom []))

(def ^:private logger
  "Prints the app's own log events (e.g. the LEAP importer's per-page progress)
  and keeps the importer's ones to tell whether the pull succeeded."
  (reify duct.logger/Logger
    (-log [_ level _ _ _ _ event data]
      (when (str/starts-with? (str event) ":leap-api-policy-importer")
        (swap! importer-events conj [event data]))
      (when (#{:info :warn :error :fatal :report} level)
        (say (str/upper-case (name level)) event
             (if (instance? Throwable data) (ex-message data) (pr-str data)))))))

;;; Spreadsheet

(defn- zip-xml [^ZipFile zip path]
  (with-open [in (.getInputStream zip (.getEntry zip path))]
    ;; Type-hinted parse: clojure.xml's default one reflects into JDK internals, which warns on Java 11.
    (xml/parse in (fn [^InputStream s ^DefaultHandler ch]
                    (.parse (.newSAXParser (SAXParserFactory/newInstance)) s ch)))))

(defn- texts [node]
  (cond
    (string? node) [node]
    (= :t (:tag node)) (filter string? (:content node))
    :else (mapcat texts (:content node))))

(defn- read-first-sheet
  "Rows of the first sheet as maps keyed by the header row's text.
  Hidden rows are included: the file hides rows, it does not filter them."
  [path]
  (with-open [zip (ZipFile. ^String path)]
    (let [shared (when (.getEntry zip "xl/sharedStrings.xml")
                   (mapv #(apply str (texts %)) (:content (zip-xml zip "xl/sharedStrings.xml"))))
          rid (-> (zip-xml zip "xl/workbook.xml") :content
                  (->> (filter #(= :sheets (:tag %)))) first :content first
                  :attrs :r:id)
          target (->> (zip-xml zip "xl/_rels/workbook.xml.rels") :content
                      (filter #(= rid (get-in % [:attrs :Id])))
                      first :attrs :Target)
          sheet (zip-xml zip (str "xl/" (str/replace target #"^/?xl/" "")))
          cell-value (fn [{:keys [attrs content]}]
                       (let [v (some #(when (= :v (:tag %)) (first (:content %))) content)]
                         (case (:t attrs)
                           "s" (nth shared (Long/parseLong v))
                           "inlineStr" (apply str (texts {:content content}))
                           v)))
          rows (for [row (->> sheet :content (filter #(= :sheetData (:tag %))) first :content)]
                 (into {} (for [c (:content row)]
                            [(re-find #"[A-Z]+" (get-in c [:attrs :r])) (cell-value c)])))
          header (first rows)]
      (vec (for [row (rest rows) :when (seq row)]
             (into {} (for [[col title] header] [title (get row col)])))))))

;;; Plan

(def ^:private actions
  {"Delete doesn't match the current form" :delete
   "Delete" :delete
   "Delete and Pull from API" :delete-and-pull})

(defn- topic->table
  "Initiatives and policies are their own tables. The other topics are resource
  types; the three \"[]\" rows are resources whose type was saved as \"[]\"."
  [topic]
  (case topic
    "initiative" "initiative"
    "policy" "policy"
    "[]" "resource"
    nil))

(defn- normalize [s]
  (some-> s (str/replace #"[\\\"]" "") (str/replace #"\s+" " ") str/trim str/lower-case not-empty))

(defn- db-row [conn table id]
  (first (jdbc/query conn [(str "SELECT id, url, "
                                (if (= table "initiative") "q2 #>> '{}'" "title")
                                " AS title FROM " table " WHERE id = ?")
                           id])))

(defn- plan-row
  "The sheet row with what the script will do to it. The same ID exists in several
  tables, so a row is only deleted when its title or URL matches the DB row."
  [conn {:strs [ID Topic Title URL] action "Action Needed" :as row}]
  (let [table (topic->table Topic)
        id (some-> ID str (Double/parseDouble) long)
        found (when (and table id) (db-row conn table id))]
    (merge {:row row :table table :id id :title Title :url URL :action (actions action)
            ;; The DB title, as the page shows it (the sheet's can be wrong or quoted); used in the log.
            :name (some-> (or (:title found) Title) (str/replace #"[\\\"]" "") str/trim)}
           (cond
             (not (and table id (actions action))) {:status :unknown}
             (not found) {:status :already-deleted}
             (or (= (normalize Title) (normalize (:title found)))
                 (= (normalize URL) (normalize (:url found)))) {:status :to-delete}
             :else {:status :mismatch :db-title (:title found) :db-url (:url found)}))))

(defn- akvo-rows [rows]
  (filter #(= "AKVO" (some-> (get % "BY") str/trim)) rows))

(defn- print-plan [planned]
  (say "Rows with BY = AKVO:" (count planned))
  (doseq [[[table action status] rows] (sort-by (comp str key)
                                                (group-by (juxt :table :action :status) planned))]
    (say (format "  %-10s %-16s %-16s %d" table (some-> action name) (name status) (count rows))))
  (doseq [{:keys [status table id title db-title url db-url row]} planned
          :when (#{:mismatch :unknown} status)]
    (say "  !" (name status) table id (pr-str title)
         (if (= status :mismatch)
           (str "| DB: " (pr-str db-title) " " url " / " db-url)
           (pr-str row)))))

;;; Delete

(defn- delete! [config {:keys [table id]}]
  (let [result (#'gpml.handler.detail/delete-resource config id table
                                                      (h.r.permission/entity-type->context-type table))]
    ;; delete-resource loses the topic before its own translation clean-up step, so the
    ;; translations would stay behind. The sheet's resources (type "[]") have none.
    (when (:success? result)
      (svc.topic.translation/delete-topic-translations config table id))
    result))

(defn- delete-all! [config to-delete]
  (let [n (count to-delete)]
    (doall
     (map-indexed
      (fn [i {:keys [table id name] :as p}]
        (let [result (try (delete! config p)
                          (catch Exception e {:success? false :error-details (ex-message e)}))]
          (say (format "[%d/%d]" (inc i) n)
               (if (:success? result) "deleted" "FAILED to delete")
               table id (pr-str name)
               (if (:success? result) "" (pr-str (dissoc result :success?))))
          (assoc p :deleted? (boolean (:success? result)))))
      to-delete))))

;;; Pull

(defn- leap-policies [conn]
  (into {} (map (juxt :id identity))
        (jdbc/query conn ["SELECT id, title, url, leap_api_modified FROM policy
                           WHERE leap_api_id IS NOT NULL"])))

(defn- pull! [config]
  (let [conn (-> config :db :spec)
        before (leap-policies conn)
        _ (reset! importer-events [])
        _ (#'gpml.scheduler.leap-api-policy-importer/import-policies-from-leap-api config)
        after (leap-policies conn)
        [last-event] (last @importer-events)]
    {:success? (contains? #{:leap-api-policy-importer.import-completed
                            :leap-api-policy-importer.import-completed-with-limit}
                          last-event)
     :created (sort-by :id (vals (apply dissoc after (keys before))))
     :updated (sort-by :id (for [[id p] after
                                 :let [old (get before id)]
                                 :when (and old (not= (:leap_api_modified old) (:leap_api_modified p)))]
                             p))
     :policy-by-url (into {} (map (juxt (comp normalize :url) identity)) (vals after))}))

;;; Main

(defn- datasource []
  (let [url (or (System/getenv "DATABASE_URL")
                (throw (ex-info "DATABASE_URL is not set" {})))]
    (doto (HikariDataSource.)
      (.setJdbcUrl url)
      (.setMaximumPoolSize 4))))

(defn- run [path apply?]
  (with-open [^HikariDataSource ds (datasource)]
    (let [conn {:datasource ds}
          config {:db {:spec conn} :logger logger}
          _ (say "Database:" (re-find #"//[^/?]+/[^?]*" (System/getenv "DATABASE_URL"))
                 (if apply? "(APPLY)" "(dry run)"))
          _ (say "Spreadsheet:" path)
          planned (mapv #(plan-row conn %) (akvo-rows (read-first-sheet path)))
          blocked (filter (comp #{:mismatch :unknown} :status) planned)
          to-delete (filter (comp #{:to-delete} :status) planned)
          to-pull (filter (comp #{:delete-and-pull} :action) planned)]
      (print-plan planned)
      (cond
        (seq blocked)
        (do (say "Stopped: fix the rows marked ! first. Nothing was changed.") 1)

        (not apply?)
        (do (say "Dry run: would delete" (count to-delete) "rows, then run the LEAP pull."
                 "Run again with --apply to do it.")
            0)

        :else
        (let [deleted (delete-all! config to-delete)
              failed (remove :deleted? deleted)]
          (say "Deleted" (count (filter :deleted? deleted)) "rows:"
               (pr-str (frequencies (map :table (filter :deleted? deleted)))))
          (if (seq failed)
            (do (say "Stopped before the LEAP pull:" (count failed) "deletions failed.") 1)
            (do
              (say "LEAP pull: starting")
              (let [{:keys [success? created updated policy-by-url]} (pull! config)]
                (say "LEAP pull:" (if success? "completed" "FAILED")
                     "- created" (count created) "policies, updated" (count updated))
                (doseq [{:keys [id title url]} created]
                  (say "  created policy" id (pr-str title) url))
                (say "  updated policies:" (str/join ", " (map :id updated)))
                (say "\"Delete and Pull from API\" rows:")
                (doseq [{:keys [id name url]} to-pull
                        :let [p (get policy-by-url (normalize url))]]
                  (say "  policy" id (pr-str name) "->"
                       (if p (str "now policy " (:id p)) "not in LEAP, not pulled")))
                (if success? 0 1)))))))))

(let [[path & flags] *command-line-args*]
  (when-not path
    (println "Usage: lein run -m clojure.main scripts/clean_up_list.clj <spreadsheet.xlsx> [--apply]")
    (System/exit 2))
  (System/exit (run path (some #{"--apply"} flags))))

;; Serial: with-redefs swaps the LEAP fetch globally, which races under eftest :multithread.
(ns ^:eftest/synchronized gpml.scheduler.leap-api-policy-importer-test
  (:require
   [clojure.java.jdbc :as jdbc]
   [clojure.test :refer [deftest is testing use-fixtures]]
   [gpml.fixtures :as fixtures]
   [gpml.scheduler.leap-api-policy-importer :as importer]
   [integrant.core :as ig]
   [jsonista.core :as j]))

(use-fixtures :each fixtures/with-test-system)

(defn- leap-policy [id title updated]
  {:id id
   :title {:en title}
   :updated updated
   :status "in force"
   :files []
   :link (str "https://leap.unep.org/en/countries/nl/national-legislation/" id)})

(def ^:private policy-a (leap-policy "0b6f4f8e-0000-4000-8000-00000000000a" "Policy A" "2025-01-01T00:00:00Z"))
(def ^:private policy-b (leap-policy "0b6f4f8e-0000-4000-8000-00000000000b" "Policy B" "2025-01-01T00:00:00Z"))
(def ^:private policy-c (leap-policy "0b6f4f8e-0000-4000-8000-00000000000c" "Policy C" "2025-01-01T00:00:00Z"))

(defn- ok [items]
  {:status 200 :body (j/write-value-as-string items)})

(def ^:private gateway-timeout {:status 504 :reason-phrase "Gateway Time-out"})

(defn- fake-leap
  "Serves `responses-by-page`: page -> seq of responses, one per call; the last one repeats.
  Pages not listed return an empty list, which ends the import. Every call is recorded in `calls`."
  [calls responses-by-page]
  (let [served (atom {})]
    (fn [{:keys [page] :as opts}]
      (swap! calls conj opts)
      (let [responses (get responses-by-page page [(ok [])])
            n (get (swap! served update page (fnil inc 0)) page)
            response (nth responses (dec (min n (count responses))))]
        (if (instance? Throwable response)
          (throw response)
          response)))))

(defn- run-import! [config responses-by-page]
  (let [calls (atom [])]
    (with-redefs [importer/fetch-policies-from-leap-api (fake-leap calls responses-by-page)
                  importer/leap-api-retry-delays-ms [0 0]]
      (#'importer/import-policies-from-leap-api config))
    @calls))

(defn- imported-policies [config]
  (jdbc/query (-> config :db :spec)
              ["SELECT leap_api_id::text, title, review_status::text FROM policy
                WHERE leap_api_id IS NOT NULL ORDER BY title"]))

(defn- titles [config]
  (mapv :title (imported-policies config)))

(defn- with-common-config
  "Calls `f` with the common config of a started system, halting it afterwards
  so its DB connection pools are released."
  [f]
  (let [system (ig/init fixtures/*system* [:gpml.config/common])]
    (try
      (f (get system [:duct/const :gpml.config/common]))
      (finally
        (ig/halt! system)))))

(deftest import-all-pages-test
  (with-common-config
    (fn [config]
      (run-import! config {0 [(ok [policy-a policy-b])]
                           1 [(ok [policy-c])]})
      (testing "every LEAP record becomes an approved policy"
        (is (= ["Policy A" "Policy B" "Policy C"] (titles config)))
        (is (every? #(= "APPROVED" (:review_status %)) (imported-policies config)))))))

(deftest small-pages-test
  (with-common-config
    (fn [config]
      (let [calls (run-import! config {0 [(ok [policy-a])]})]
        (testing "pages are requested small enough for LEAP to answer within its 60s gateway timeout"
          (is (seq calls))
          (is (every? #(= 50 (:items-per-page %)) calls)))))))

(deftest retry-transient-gateway-timeout-test
  (with-common-config
    (fn [config]
      (let [calls (run-import! config {0 [gateway-timeout (ok [policy-a])]})]
        (testing "a 504 is retried and the import completes"
          (is (= ["Policy A"] (titles config)))
          (is (= [0 0 1] (mapv :page calls))))))))

(deftest retry-request-exception-test
  (with-common-config
    (fn [config]
      (run-import! config {0 [(java.net.SocketTimeoutException. "Read timed out") (ok [policy-a])]})
      (testing "a socket timeout is retried and the import completes"
        (is (= ["Policy A"] (titles config)))))))

(deftest give-up-after-retries-test
  (with-common-config
    (fn [config]
      (let [calls (run-import! config {0 [gateway-timeout]})]
        (testing "a page that keeps failing is tried 3 times, then the import stops"
          (is (= [0 0 0] (mapv :page calls)))
          (is (empty? (titles config))))))))

(deftest no-retry-on-client-error-test
  (with-common-config
    (fn [config]
      (let [calls (run-import! config {0 [{:status 404 :reason-phrase "Not Found"}]})]
        (testing "a 4xx is not retried"
          (is (= [0] (mapv :page calls))))))))

(deftest failure-mid-run-keeps-earlier-pages-test
  (with-common-config
    (fn [config]
      (run-import! config {0 [(ok [policy-a])]
                           1 [gateway-timeout]
                           2 [(ok [policy-c])]})
      (testing "pages imported before the failing page are kept, later pages are not fetched"
        (is (= ["Policy A"] (titles config)))))))

(deftest update-only-when-leap-is-newer-test
  (with-common-config
    (fn [config]
      (run-import! config {0 [(ok [policy-a])]})
      (testing "an older LEAP record does not overwrite the policy"
        (run-import! config {0 [(ok [(assoc policy-a :title {:en "Older title"} :updated "2024-01-01T00:00:00Z")])]})
        (is (= ["Policy A"] (titles config))))
      (testing "a newer LEAP record updates the policy in place"
        (run-import! config {0 [(ok [(assoc policy-a :title {:en "Newer title"} :updated "2026-01-01T00:00:00Z")])]})
        (is (= ["Newer title"] (titles config)))))))

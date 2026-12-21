(ns gpml.handler.chat-curated-channel
  (:require
   [gpml.handler.resource.permission :as h.r.permission]
   [gpml.handler.responses :as r]
   [gpml.service.chat-curated-channel :as srv.cc-channel]
   [integrant.core :as ig]))

(defn- get-chat-curated-channels [config {:keys [user]}]
  (if-not (h.r.permission/operation-allowed?
           config
           {:user-id (:id user)
            :entity-type :application
            :custom-permission :list-chat-curated-channels
            :root-context? true})
    (r/forbidden {:message "Unauthorized"})
    (let [result (srv.cc-channel/get-chat-curated-channels config
                                                           {})]
      (if (:success? result)
        (r/ok {:success? true
               :chat_curated_channels (:chat-curated-channels result)})
        (r/server-error result)))))

(defmethod ig/init-key :gpml.handler.chat-curated-channel/get
  [_ config]
  (fn [req]
    (get-chat-curated-channels config req)))

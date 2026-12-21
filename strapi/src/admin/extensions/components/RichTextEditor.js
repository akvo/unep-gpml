import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Editor } from "@tinymce/tinymce-react";
import { request } from "@strapi/helper-plugin";
import pluginId from "@sklinet/strapi-plugin-tinymce/admin/src/pluginId";
import taskRequests from "@sklinet/strapi-plugin-tinymce/admin/src/api/settings";
import { prefixFileUrlWithBackendUrl } from "@strapi/helper-plugin";

// Copy of the TinyMCE plugin's Editor (1.0.7), see onEditorChange
const TinyEditor = ({ onChange, name, value }) => {
    const [pluginConfig, setPluginConfig] = useState();
    const [apiKey, setApiKey] = useState("");
    const [loading, setLoading] = useState(true);
    // Set once the user edits; see onEditorChange
    const touched = useRef(false);
    const uploadUrl = `${prefixFileUrlWithBackendUrl("/api/upload")}`;

    useEffect(() => {
        const getApiKey = async () => {
            const data = await taskRequests.getSettings();
            if (data) {
                return setApiKey(data.data.apiKey);
            }
        };
        const getPluginConfig = async () => {
            const editor = await request(`/${pluginId}/config/editor`, {
                method: "GET",
            });
            if (editor) {
                setPluginConfig(editor);
            }
        };
        getApiKey().then(() => {
            setLoading(false)
        });
        getPluginConfig();
    }, []);

    return (
        !loading && pluginConfig ?
            <Editor
                apiKey={apiKey || ""}
                value={value}
                tagName={name}
                onInit={(evt, editor) => {
                    editor.on("keydown input paste cut drop ExecCommand", () => {
                        touched.current = true;
                    });
                }}
                onEditorChange={(editorContent) => {
                    // TinyMCE reformats the stored HTML when it loads it; only
                    // report changes made by the user, so opening an entry
                    // doesn't count as modifying it
                    if (!touched.current) return;
                    onChange({ target: { name, value: editorContent } });
                }}
                outputFormat={pluginConfig?.outputFormat || "html"}
                init={{
                    ...pluginConfig?.editorConfig,
                    images_upload_handler: async (blobInfo) => {
                      const formData = new FormData();
                      formData.append("files", blobInfo.blob());
                      const response = await fetch(uploadUrl, {
                        method: "POST",
                        headers: {
                          Authorization: "Bearer ",
                        },
                        body: formData,
                      })
                        .then((response) => response.json())
                        .catch(function (err) {
                          console.log("error:", err);
                        });
                        return response?.[0]?.url || '';
                    },
                  }}
            />
            : <></>
    );
};
TinyEditor.propTypes = {
    onChange: PropTypes.func.isRequired,
    name: PropTypes.string.isRequired,
    value: PropTypes.string,
};
export default TinyEditor;

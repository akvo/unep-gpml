import RichTextField from './extensions/components/RichTextField';

export default {
  config: {
    locales: [],
  },
  bootstrap(app) {
    // Replaces the TinyMCE plugin's rich text field (registered before this
    // runs) with a copy that doesn't mark entries as changed on load
    app.addFields({ type: 'wysiwyg', Component: RichTextField });
  },
};

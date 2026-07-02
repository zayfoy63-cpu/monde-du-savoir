// Éditeur de texte riche basé sur Tiptap (gras, titres, listes).

import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

function Barre({ editor }) {
  if (!editor) return null;
  const btn = (actif, onClick, label) => (
    <button
      type="button"
      className={actif ? 'tt-btn actif' : 'tt-btn'}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {label}
    </button>
  );
  return (
    <div className="tt-barre">
      {btn(editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), <b>G</b>)}
      {btn(editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), <i>I</i>)}
      {btn(
        editor.isActive('heading', { level: 1 }),
        () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
        'H1'
      )}
      {btn(
        editor.isActive('heading', { level: 2 }),
        () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        'H2'
      )}
      {btn(
        editor.isActive('bulletList'),
        () => editor.chain().focus().toggleBulletList().run(),
        '• Liste'
      )}
      {btn(
        editor.isActive('orderedList'),
        () => editor.chain().focus().toggleOrderedList().run(),
        '1. Liste'
      )}
    </div>
  );
}

export default function EditeurTiptap({ contenu, onChange, editable = true }) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: contenu || '',
    editable,
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
  });

  // Met à jour le contenu si la prop change de l'extérieur (ouverture d'une autre carte).
  useEffect(() => {
    if (editor && contenu !== undefined && contenu !== editor.getHTML()) {
      editor.commands.setContent(contenu || '', false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, contenu]);

  return (
    <div className="tt-editeur">
      {editable && <Barre editor={editor} />}
      <EditorContent editor={editor} className="tt-contenu" />
    </div>
  );
}

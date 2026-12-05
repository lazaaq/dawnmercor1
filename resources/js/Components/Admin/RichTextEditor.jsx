import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
    Autoformat,
    BlockQuote,
    Bold,
    ClassicEditor,
    Essentials,
    ImageBlock,
    ImageInsertViaUrl,
    ImageTextAlternative,
    ImageToolbar,
    Italic,
    List,
    Paragraph,
    PasteFromOffice,
    SourceEditing,
    Subscript,
    Superscript,
    Table,
    TableToolbar,
    Underline,
} from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';
import { useState } from 'react';

const baseConfig = {
    // CKEditor 5 dipakai di bawah lisensi GPL-2.0+.
    licenseKey: 'GPL',
    plugins: [
        Essentials,
        Paragraph,
        Autoformat,
        PasteFromOffice,
        Bold,
        Italic,
        Underline,
        Subscript,
        Superscript,
        List,
        BlockQuote,
        Table,
        TableToolbar,
        ImageBlock,
        ImageInsertViaUrl,
        ImageToolbar,
        ImageTextAlternative,
        SourceEditing,
    ],
    toolbar: {
        items: [
            'undo', 'redo', '|',
            'bold', 'italic', 'underline', 'subscript', 'superscript', '|',
            'bulletedList', 'numberedList', 'blockQuote', '|',
            'insertTable', 'insertImage', '|',
            'sourceEditing',
        ],
        shouldNotGroupWhenFull: false,
    },
    table: { contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'] },
    image: { toolbar: ['imageTextAlternative'] },
};

// Varian ringkas untuk opsi jawaban: format teks, rumus sederhana (sub/sup), dan gambar.
const compactToolbar = {
    items: ['bold', 'italic', 'underline', 'subscript', 'superscript', '|', 'insertImage', 'sourceEditing'],
    shouldNotGroupWhenFull: false,
};

/**
 * Editor teks kaya untuk isian soal. Admin tidak perlu menulis HTML; hasilnya tetap disimpan sebagai HTML.
 * Nilai awal hanya dibaca sekali. Untuk mengosongkan editor dari luar, ganti prop `key`.
 */
export default function RichTextEditor({ value, onChange, placeholder, id, compact = false }) {
    const [initial] = useState(value ?? '');
    const config = compact ? { ...baseConfig, toolbar: compactToolbar } : baseConfig;

    return (
        <div className={`rich-editor ${compact ? 'rich-editor-compact' : ''}`} id={id}>
            <CKEditor
                editor={ClassicEditor}
                config={{ ...config, placeholder, initialData: initial }}
                onChange={(_, editor) => onChange(editor.getData())}
            />
        </div>
    );
}

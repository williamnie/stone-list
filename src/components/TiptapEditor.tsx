import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import TiptapImage from '@tiptap/extension-image';
import { wrappingInputRule } from '@tiptap/core';
import { useEffect } from 'react';
import './TiptapEditor.css'; // We'll create this next

interface Props {
    content: string;
    onChange: (content: string) => void;
    editable?: boolean;
    onBlur?: () => void;
    autofocus?: boolean;
}

const TiptapEditor = ({ content, onChange, editable = true, onBlur, autofocus }: Props) => {
    useEffect(() => {
        console.log(`[TiptapEditor] Mounted with content length: ${content?.length}. Has Image: ${content?.includes('<img')}`);
    }, []);
    console.log('content', content);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                bulletList: {
                    keepMarks: true,
                    keepAttributes: false,
                },
                orderedList: {
                    keepMarks: true,
                    keepAttributes: false,
                },
            }),
            TaskList,
            TaskItem.extend({
                addInputRules() {
                    return [
                        wrappingInputRule({
                            find: /^\s*([-+*]\s)?\[([ |x])\]\s$/,
                            type: this.type,
                            getAttributes: (match: RegExpMatchArray) => ({
                                checked: match[match.length - 1] === 'x',
                            }),
                        }),
                    ]
                }
            }).configure({
                nested: true,
            }),
            TiptapImage.configure({
                allowBase64: true,
                inline: true,
            }),
        ],
        content: content,
        editorProps: {
            attributes: {
                class: 'prose prose-sm max-w-none focus:outline-none min-h-[40px] prose-p:my-0.5 prose-headings:my-1 prose-ul:my-0.5 prose-ol:my-0.5 prose-li:my-0 prose-li:m-0',
            },
            handlePaste: (view, event) => {
                const items = Array.from(Object.values(event.clipboardData?.items || {}));
                const imageItem = items.find((item) => item.type.startsWith('image'));

                if (imageItem) {
                    const file = imageItem.getAsFile();
                    if (file) {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                            const result = e.target?.result;
                            if (typeof result === 'string') {
                                // Create an image element to load the base64 data
                                const img = document.createElement('img');
                                img.onload = () => {
                                    // Canvas for compression
                                    const canvas = document.createElement('canvas');
                                    const ctx = canvas.getContext('2d');
                                    const MAX_WIDTH = 1200;
                                    const MAX_HEIGHT = 1200;
                                    let width = img.width;
                                    let height = img.height;

                                    if (width > height) {
                                        if (width > MAX_WIDTH) {
                                            height *= MAX_WIDTH / width;
                                            width = MAX_WIDTH;
                                        }
                                    } else {
                                        if (height > MAX_HEIGHT) {
                                            width *= MAX_HEIGHT / height;
                                            height = MAX_HEIGHT;
                                        }
                                    }

                                    canvas.width = width;
                                    canvas.height = height;
                                    ctx?.drawImage(img, 0, 0, width, height);

                                    // Compress to JPEG with 0.7 quality
                                    // Use 'image/jpeg' to ensure compression (png doesn't compress well for photos)
                                    // But for screenshots (text), PNG is better? 
                                    // Let's use JPEG for safety on size, or maybe varying based on source type?
                                    // For simplicity and guaranteed size reduction, JPEG 0.8 is good general purpose.
                                    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);

                                    view.dispatch(view.state.tr.replaceSelectionWith(
                                        view.state.schema.nodes.image.create({ src: compressedDataUrl })
                                    ));
                                };
                                img.src = result;
                            }
                        };
                        reader.readAsDataURL(file);
                        return true;
                    }
                }
                return false;
            },
        },
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
        onBlur: () => {
            onBlur?.();
        },
        editable: editable,
        autofocus: autofocus ? 'end' : false,
    });

    // Sync content updates if they come from outside (e.g. switching tasks)
    useEffect(() => {
        if (editor && content !== editor.getHTML()) {
            console.log(`[TiptapEditor] Content prop changed. Length: ${content?.length}. Has Image: ${content?.includes('<img')}`);
            // Compare to avoid cursor jumping or infinite loops
            // Simple check: if content is drastically different (like new task loaded)
            // For now, we rely on the parent key=todo.id to remount the editor for new tasks
            if (!editor.isFocused) {
                editor.commands.setContent(content);
            }
        }
    }, [content, editor]);

    // Re-focus if needed
    useEffect(() => {
        if (editor && autofocus && !editor.isFocused) {
            editor.commands.focus('end');
        }
    }, [autofocus, editor]);

    if (!editor) {
        return null;
    }

    return <EditorContent editor={editor} />;
};

export default TiptapEditor;

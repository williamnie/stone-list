import { useState, useRef } from "react";
import { useTodoStore } from "../lib/store";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Edit2, Eye, Bold, Italic, Link } from "lucide-react";
import { clsx } from "clsx";
import { useHotkeys } from "react-hotkeys-hook";

const NoteEditor = () => {
    const { activeTodoId, todos, updateTodo } = useTodoStore();
    const todo = todos.find((t) => t.id === activeTodoId);
    const [mode, setMode] = useState<'edit' | 'preview'>('preview');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useHotkeys("meta+e", (e) => {
        if (!todo) return;
        e.preventDefault();
        setMode(mode === 'edit' ? 'preview' : 'edit');
    });

    const insertText = (before: string, after: string = "") => {
        if (!todo || mode !== 'edit') return;
        const textarea = textareaRef.current || document.querySelector('textarea');
        if (!textarea) return;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const selected = text.substring(start, end);
        const newText = text.substring(0, start) + before + selected + after + text.substring(end);
        updateTodo(todo.id, { note: newText });

        // Restore selection and focus after React rerender
        requestAnimationFrame(() => {
            textarea.focus();
            textarea.setSelectionRange(start + before.length, end + before.length);
        });
    };

    // Debug: Monitor keyboard events
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'v') {
            console.log("Cmd+V detected via onKeyDown");
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        console.log("HandlePaste triggered (type: " + e.type + ")");
        const items = e.clipboardData.items;
        console.log("Clipboard items:", items.length);

        for (const item of items) {
            console.log("Item type:", item.type);
            if (item.type.indexOf("image") === 0) {
                e.preventDefault();
                const blob = item.getAsFile();
                if (!blob) continue;

                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64 = event.target?.result as string;
                    if (base64) {
                        console.log("Inserting image...");
                        insertText(`![Image](${base64})`);
                    }
                };
                reader.readAsDataURL(blob);
                return;
            }
        }
    };

    if (!todo) return null;

    return (
        <div className="flex-1 flex flex-col h-full bg-white">
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Note</h3>
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => setMode('edit')}
                        className={clsx(
                            "p-1.5 rounded transition-colors",
                            mode === 'edit' ? "bg-gray-100 text-mac-accent" : "text-gray-400 hover:bg-gray-50"
                        )}
                    >
                        <Edit2 size={14} />
                    </button>
                    <button
                        onClick={() => setMode('preview')}
                        className={clsx(
                            "p-1.5 rounded transition-colors",
                            mode === 'preview' ? "bg-gray-100 text-mac-accent" : "text-gray-400 hover:bg-gray-50"
                        )}
                    >
                        <Eye size={14} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
                {mode === 'edit' ? (
                    <textarea
                        ref={textareaRef}
                        className="w-full h-full resize-none border-none outline-none text-sm font-mono leading-relaxed placeholder-gray-300 select-text"
                        placeholder="Add some notes... (Markdown supported)"
                        value={todo.note}
                        onChange={(e) => updateTodo(todo.id, { note: e.target.value })}
                        onPasteCapture={handlePaste}
                        onKeyDown={handleKeyDown}
                        autoFocus
                    />
                ) : (
                    <div className="prose prose-sm max-w-none prose-slate">
                        {todo.note ? (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {todo.note}
                            </ReactMarkdown>
                        ) : (
                            <p className="text-gray-300 italic">No notes added yet.</p>
                        )}
                    </div>
                )}
            </div>

            {mode === 'edit' && (
                <div className="px-4 py-2 border-t border-gray-100 flex items-center gap-4 text-gray-400">
                    <Bold size={14} className="cursor-pointer hover:text-gray-600" />
                    <Italic size={14} className="cursor-pointer hover:text-gray-600" />
                    <Link size={14} className="cursor-pointer hover:text-gray-600" />
                    <span className="text-[10px] ml-auto">⌘ + E to preview</span>
                </div>
            )}
        </div>
    );
};

export default NoteEditor;

import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Todo, useTodoStore } from "../lib/store";
import { ChevronRight, ChevronDown, CheckSquare, Square } from "lucide-react";
import { clsx } from "clsx";
import TiptapEditor from "./TiptapEditor";
import { useHotkeys } from "react-hotkeys-hook";

interface Props {
    todo: Todo;
    depth: number;
}

const TodoItem = ({ todo, depth }: Props) => {
    const { t } = useTranslation();
    const {
        todos,
        activeTodoId,
        setActiveTodoId,
        updateTodo,
        toggleTodo,
        deleteTodo,
        addTodo,
        indentTodo
    } = useTodoStore();

    const [isEditing, setIsEditing] = useState(todo.title === "");
    const [isExpanded, setIsExpanded] = useState(true);
    const [isCompleting, setIsCompleting] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const { activeGroupId } = useTodoStore();
    const isCompletedView = activeGroupId === "__completed__";

    const handleToggle = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (!todo.completed && !isCompletedView) {
            setIsCompleting(true);
            setTimeout(() => {
                toggleTodo(todo.id);
                setIsCompleting(false);
            }, 400); // Wait for animation
        } else {
            toggleTodo(todo.id);
        }
    };

    const children = todos
        .filter((t) => t.parent_id === todo.id)
        .filter((t) => isCompletedView || !t.completed) // Filter children too
        .sort((a, b) => a.order - b.order);

    const hasChildren = children.length > 0;
    const isActive = activeTodoId === todo.id;

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isEditing]);

    const [localTitle, setLocalTitle] = useState(todo.title || "");

    useEffect(() => {
        setLocalTitle(todo.title);
    }, [todo.title]);

    const handleBlur = () => {
        setIsEditing(false);
        if (localTitle !== todo.title) {
            updateTodo(todo.id, { title: localTitle });
        }
    };

    // Local shortcuts when active
    useHotkeys("space", (e) => {
        if (isActive && !isEditing) {
            e.preventDefault();
            addTodo(todo.group_id, todo.parent_id, "");
        }
    }, { enabled: isActive });

    const [showNote, setShowNote] = useState(false);
    const [isNoteEditing, setIsNoteEditing] = useState(false);

    // Auto-collapse note when task becomes inactive
    useEffect(() => {
        if (!isActive) {
            setShowNote(false);
            setIsNoteEditing(false);
        }
    }, [isActive]);

    // Toggle note visibility when active and Enter is pressed (if not editing title)
    // If editing title, Enter should stop editing title and start editing note
    const handleTitleKeyDown = (e: React.KeyboardEvent) => {
        if (e.nativeEvent.isComposing) {
            return;
        }
        if (e.key === "Enter") {
            e.preventDefault();
            setIsEditing(false);
            if (localTitle !== todo.title) {
                updateTodo(todo.id, { title: localTitle });
            }
            setShowNote(true);
            setIsNoteEditing(true);
        } else if (e.key === "Escape") {
            setIsEditing(false);
            setLocalTitle(todo.title); // Revert
        }
    };

    useHotkeys("enter", (e) => {
        if (isActive && !isEditing && !isNoteEditing) {
            e.preventDefault();
            setShowNote(true);
            setIsNoteEditing(true);
        }
    }, { enabled: isActive });

    // ... (other hotkeys remain) ...

    useHotkeys("tab", (e) => {
        if (isActive) {
            e.preventDefault();
            indentTodo(todo.id, "in");
        }
    }, { enabled: isActive });

    useHotkeys("shift+tab", (e) => {
        if (isActive) {
            e.preventDefault();
            indentTodo(todo.id, "out");
        }
    }, { enabled: isActive });

    useHotkeys("backspace", (e) => {
        if (isActive && !isEditing && (e.metaKey)) {
            e.preventDefault();
            deleteTodo(todo.id);
        }
    }, { enabled: isActive });

    // Allow Enter key in note textarea to add new lines, but Shift+Enter to maybe close? 
    // Standard behavior: Enter in textarea adds line. Escape closes.

    return (
        <div className={clsx(
            "flex flex-col transition-all duration-500",
            isCompleting && "opacity-0 -translate-x-full scale-95"
        )}>
            <div
                onClick={(e) => {
                    e.stopPropagation();
                    setActiveTodoId(todo.id);
                }}
                className={clsx(
                    "group flex flex-col py-2 px-3 rounded-lg transition-all cursor-default border-b border-gray-50",
                    isActive ? "bg-blue-50/50 shadow-sm z-10" : "hover:bg-gray-50",
                    todo.completed && "opacity-60"
                )}
                style={{ marginLeft: `${depth * 24}px` }}
            >
                <div className="flex items-start">
                    {/* Expand/Collapse Children Button */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsExpanded(!isExpanded);
                        }}
                        className={clsx(
                            "p-0.5 mt-0.5 hover:bg-gray-200 rounded transition-colors mr-1 text-gray-400",
                            !hasChildren && "invisible"
                        )}
                    >
                        {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    </button>

                    {/* Completion Checkbox */}
                    <button
                        onClick={handleToggle}
                        className="mr-3 mt-0.5 text-gray-400 hover:text-mac-accent transition-colors"
                    >
                        {todo.completed ? (
                            <CheckSquare size={18} className="text-mac-accent" />
                        ) : (
                            <Square size={18} />
                        )}
                    </button>

                    <div className="flex-1 flex flex-col min-w-0">
                        {/* Title Row */}
                        {isEditing ? (
                            <input
                                ref={inputRef}
                                className="w-full bg-transparent border-none outline-none text-[15px] font-medium text-gray-900 placeholder-gray-400"
                                value={localTitle || ""}
                                onChange={(e) => setLocalTitle(e.target.value)}
                                onBlur={handleBlur}
                                onKeyDown={handleTitleKeyDown}
                                autoFocus
                            />
                        ) : (
                            <span
                                onDoubleClick={() => setIsEditing(true)}
                                className={clsx(
                                    "text-[15px] font-medium outline-none truncate",
                                    todo.completed ? "line-through text-gray-400" : "text-gray-900"
                                )}
                            >
                                {todo.title || t('todoItem.newTodo')}
                            </span>
                        )}

                        {/* Note Section */}
                        {showNote && (
                            <div className="mt-2 animate-in fade-in slide-in-from-top-1 duration-200">
                                <TiptapEditor
                                    content={todo.note || ""}
                                    onChange={(content) => updateTodo(todo.id, { note: content })}
                                    autofocus={true}
                                />
                            </div>
                        )}

                        {/* Collapsed Preview */}
                        {!showNote && todo.note && (
                            <div
                                onClick={() => setShowNote(true)}
                                className="text-[11px] text-gray-500 mt-0.5 cursor-pointer hover:text-gray-700 w-full rich-text-preview"
                                dangerouslySetInnerHTML={{ __html: todo.note }}
                            />
                        )}
                    </div>
                </div>
            </div>

            {isExpanded && hasChildren && (
                <div className="mt-1">
                    {children.map((child) => (
                        <TodoItem key={child.id} todo={child} depth={depth + 1} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default TodoItem;

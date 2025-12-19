import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useTodoStore } from "../lib/store";
import { Folder, Plus, CheckSquare, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { ask, message } from "@tauri-apps/plugin-dialog";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { getDb } from "../lib/db";
import LanguageSwitcher from "./LanguageSwitcher";

interface TodoRecord {
    id: string;
    completed: number | boolean;
}

const Sidebar = () => {
    const { t } = useTranslation();
    const { groups, activeGroupId, setActiveGroupId, addGroup, deleteGroup } = useTodoStore();
    const [isAdding, setIsAdding] = useState(false);
    const [newName, setNewName] = useState("");

    const handleDeleteGroup = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();

        // Check if there are incomplete todos in this group
        const db = await getDb();
        const incompleteTodos = await db.select<TodoRecord[]>(
            "SELECT id, completed FROM todos WHERE group_id = ? AND (completed = 0 OR completed IS NULL OR completed = '0')",
            [id]
        );

        if (incompleteTodos.length > 0) {
            await message(t('sidebar.cannotDeleteMessage', { count: incompleteTodos.length }), {
                title: t('sidebar.cannotDelete'),
                kind: 'error',
            });
            return;
        }

        const yes = await ask(t('dialog.deleteGroup'), {
            title: t('dialog.appTitle'),
            kind: 'warning',
        });
        if (yes) {
            deleteGroup(id);
        }
    };

    const handleDragStart = () => {
        getCurrentWindow().startDragging();
    };

    return (
        <aside className="w-[260px] bg-mac-sidebar border-r border-[#e5e5e5] flex flex-col pt-10 h-full select-none relative">
            {/* Drag bar - dedicated region for window dragging */}
            <div
                className="absolute top-0 left-0 right-0 h-10 z-50 cursor-default"
                onMouseDown={handleDragStart}
            />
            <div className="px-4 flex flex-col flex-1 pb-4">
                {/* System Groups */}
                <div className="mb-6 space-y-0.5">
                    <div
                        onClick={() => setActiveGroupId("__completed__")}
                        className={clsx(
                            "group flex items-center px-2 py-1.5 rounded-md cursor-default text-[13px] transition-all",
                            activeGroupId === "__completed__"
                                ? "bg-mac-accent text-white"
                                : "text-gray-700 hover:bg-gray-200"
                        )}
                    >
                        <CheckSquare
                            size={14}
                            className={clsx(
                                "mr-2",
                                "text-inherit"
                            )}
                        />
                        <span className="flex-1 truncate">{t('sidebar.completed')}</span>
                    </div>
                </div>

                <div className="flex items-center justify-between mb-2 px-2">
                    <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('sidebar.groups')}</h2>
                    <button
                        onClick={() => {
                            console.log("Add Group button clicked");
                            setIsAdding(true);
                        }}
                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                    >
                        <Plus size={14} className="text-gray-600" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto flex flex-col">
                    <div className="space-y-0.5">
                        {groups.map((group) => (
                            <div
                                key={group.id}
                                onClick={() => setActiveGroupId(group.id)}
                                className={clsx(
                                    "group flex items-center px-2 py-1.5 rounded-md cursor-default text-[13px] transition-all relative",
                                    activeGroupId === group.id
                                        ? "bg-mac-accent text-white"
                                        : "text-gray-700 hover:bg-gray-200"
                                )}
                            >
                                <Folder
                                    size={14}
                                    className={clsx(
                                        "mr-2",
                                        activeGroupId === group.id ? "text-white" : "text-gray-400"
                                    )}
                                />
                                <span className="flex-1 truncate pr-6">{group.name}</span>
                                <button
                                    onClick={(e) => handleDeleteGroup(e, group.id)}
                                    className={clsx(
                                        "absolute right-2 p-1 rounded hover:bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity",
                                        activeGroupId === group.id ? "text-white" : "text-gray-400"
                                    )}
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        ))}

                        {isAdding && (
                            <div className="px-2 py-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                                <input
                                    autoFocus
                                    className="w-full bg-white border border-mac-accent outline-none px-2 py-1 rounded text-[13px]"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    onBlur={() => {
                                        setIsAdding(false);
                                        setNewName("");
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && newName.trim()) {
                                            addGroup(newName.trim());
                                            setIsAdding(false);
                                            setNewName("");
                                        } else if (e.key === "Escape") {
                                            setIsAdding(false);
                                            setNewName("");
                                        }
                                    }}
                                    placeholder={t('sidebar.groupNamePlaceholder')}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <LanguageSwitcher />
        </aside>
    );
};

export default Sidebar;

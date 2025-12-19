import { useTranslation } from "react-i18next";
import { useTodoStore, Todo } from "../lib/store";
import TodoItem from "./TodoItem";
import { Plus } from "lucide-react";
import { useHotkeys } from "react-hotkeys-hook";
import { getCurrentWindow } from "@tauri-apps/api/window";

const TodoList = () => {
    const { t } = useTranslation();
    const { todos, activeGroupId, addTodo, groups, activeTodoId, setActiveTodoId } = useTodoStore();
    const activeGroup = groups.find(g => g.id === activeGroupId);
    const isCompletedView = activeGroupId === "__completed__";

    // Helper to build the tree
    const buildTree = (parentId: string | null = null): Todo[] => {
        return todos
            .filter((t) => t.parent_id === parentId)
            .filter((t) => isCompletedView || !t.completed) // Filter out completed in normal view
            .sort((a, b) => a.order - b.order);
    };

    const rootTodos = buildTree(null);

    // Global Space shortcut for TodoList (when no todo is active or list is empty)
    useHotkeys("space", (e) => {
        if (!activeTodoId && activeGroupId && !isCompletedView) {
            e.preventDefault();
            addTodo(activeGroupId, null, "");
        }
    }, { enabled: !activeTodoId && !!activeGroupId && !isCompletedView });

    const handleDragStart = () => {
        getCurrentWindow().startDragging();
    };

    return (
        <div
            className="flex-1 flex flex-col h-full bg-white select-none relative pt-10"
            onClick={() => setActiveTodoId(null)}
        >
            {/* Drag bar - dedicated region for window dragging */}
            <div
                className="absolute top-0 left-0 right-0 h-10 z-50 cursor-default"
                onMouseDown={handleDragStart}
            />
            <div className="flex-1 flex flex-col px-8 overflow-hidden">
                <div className="flex items-center justify-between mb-8 select-none">
                    <h1 className="text-3xl font-bold text-[#1a1a1a] tracking-tight">
                        {isCompletedView ? t('sidebar.completed') : (activeGroup?.name || t('todoList.tasks'))}
                    </h1>
                    {!isCompletedView && (
                        <button
                            onClick={() => activeGroupId && addTodo(activeGroupId, null, "")}
                            className="flex items-center gap-1 px-3 py-1.5 bg-mac-accent text-white rounded-md text-xs font-medium hover:bg-blue-600 transition-colors shadow-sm"
                        >
                            <Plus size={14} />
                            {t('todoList.newTask')}
                        </button>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto pb-20">
                    {rootTodos.map((todo) => (
                        <TodoItem key={todo.id} todo={todo} depth={0} />
                    ))}
                    {rootTodos.length === 0 && (
                        <div className="mt-20 text-center">
                            <p className="text-gray-400">
                                {isCompletedView ? t('todoList.noCompletedTasks') : t('todoList.noTasks')}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TodoList;

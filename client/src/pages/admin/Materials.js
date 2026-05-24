import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './Materials.css';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { adminFetch } from '../../api/adminFetch';

const SortableBlock = ({ id, title }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        padding: '14px 16px',
        border: '1px solid #d0d7de',
        borderRadius: 10,
        marginBottom: 10,
        background: isDragging ? '#f0f7ff' : '#fff',
        cursor: 'grab',
        userSelect: 'none',
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            {title}
        </div>
    );
};

const Materials = () => {
    const sensors = useSensors(useSensor(PointerSensor));
    const [loading, setLoading] = useState(true);
    const [materials, setMaterials] = useState([]);

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const materialsRes = await adminFetch('http://localhost:5000/api/admin/getMaterials', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const materialsData = await materialsRes.json();

            if (materialsData.success) {
                const loadedMaterials = Array.isArray(materialsData.requests) ? materialsData.requests : [];
                setMaterials(loadedMaterials);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const sortableItems = useMemo(
        () =>
            materials.map((item) => ({
                ...item,
                sortableId: String(item.id),
                title: item.name || item.title || `Материал #${item.id}`,
            })),
        [materials]
    );

    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (!over || active.id === over.id) return;

        setMaterials((prev) => {
            const oldIndex = prev.findIndex((item) => String(item.id) === active.id);
            const newIndex = prev.findIndex((item) => String(item.id) === over.id);
            return arrayMove(prev, oldIndex, newIndex);
        });
    };

    return (
        <div className="admin-content-gap">
            {loading && <div>Загрузка материалов...</div>}
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={sortableItems.map((item) => item.sortableId)} strategy={verticalListSortingStrategy}>
                    {sortableItems.map((material) => (
                        <SortableBlock key={material.id} id={material.sortableId} title={material.title} />
                    ))}
                </SortableContext>
            </DndContext>
            {!loading && sortableItems.length === 0 && <div>Материалы не найдены</div>}
        </div>
    );
};

export default Materials;
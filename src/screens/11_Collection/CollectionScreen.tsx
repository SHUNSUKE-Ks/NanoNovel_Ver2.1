import { useState, useEffect } from 'react';
import { useGameStore } from '@/core/stores/gameStore';
import { useViewMode } from '@/core/hooks/useViewMode';
import { ViewSwitcher } from '@/components/data-views/ViewSwitcher';
import { TableView, type TableColumn } from '@/components/data-views/TableView';
import { GalleryView } from '@/components/data-views/GalleryView';
import { KanbanView } from '@/components/data-views/KanbanView';
import { CharacterDetailView } from '@/parts/collection/specific/CharacterDetailView';
import { NPCDetailView } from '@/parts/collection/specific/NPCDetailView';
import { EnemyDetailView } from '@/parts/collection/specific/EnemyDetailView';
import { BackgroundDetailView } from '@/parts/collection/specific/BackgroundDetailView';
import { BGMPlayerView } from '@/parts/collection/specific/BGMPlayerView';
import { StoryView } from '@/parts/collection/story/StoryView'; // [NEW] Import Story
import { StudioScreen } from '@/screens/12_Studio/StudioScreen'; // [NEW] Import Studio
import characterData from '@/data/collection/characters.json';
import enemyData from '@/data/collection/enemies.json';
import npcData from '@/data/collection/npcs.json';
import backgroundData from '@/data/collection/backgrounds.json';
import bgmData from '@/data/collection/bgm.json';
import seData from '@/data/collection/se.json';
import eventData from '@/data/collection/events.json';
import galleryData from '@/data/collection/gallery.json';
import itemData from '@/data/collection/items.json';
// Settings Views
import { SoundSettingsView } from '@/parts/collection/settings/SoundSettingsView';
import { ScreenSettingsView } from '@/parts/collection/settings/ScreenSettingsView';
import { KeyConfigView } from '@/parts/collection/settings/KeyConfigView';
// Report Views
import { ReportView } from '@/parts/collection/report/ReportView';
import './CollectionScreen.css';

// Column Definitions - Styled Renderers
const tagStyle = {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    marginRight: '4px',
    marginBottom: '2px',
};

const SOUND_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    {
        key: 'type',
        label: 'Type',
        render: (type: string) => (
            <span style={{
                ...tagStyle,
                backgroundColor: type === 'BGM' ? '#3b82f633' : '#f59e0b33',
                color: type === 'BGM' ? '#60a5fa' : '#fbbf24',
                border: `1px solid ${type === 'BGM' ? '#3b82f655' : '#f59e0b55'}`
            }}>
                {type || 'SE'}
            </span>
        )
    },
    { key: 'title', label: 'タイトル' },
    { key: 'artist', label: 'アーティスト' },
    { key: 'filename', label: 'ファイル名' },
    {
        key: 'tags',
        label: 'タグ',
        render: (tags: string[]) => (
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {(tags || []).map((tag, i) => (
                    <span
                        key={tag}
                        style={{
                            ...tagStyle,
                            backgroundColor: '#ffffff11',
                            color: '#94a3b8',
                            border: '1px solid #ffffff22'
                        }}
                    >
                        {tag}
                    </span>
                ))}
            </div>
        )
    },
    { key: 'description', label: '説明' }
];

const EVENT_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'title', label: 'タイトル' },
    {
        key: 'type',
        label: '種別',
        render: (type: string) => {
            const style = {
                ...tagStyle,
                backgroundColor: type === 'main' ? '#ef444433' : type === 'quest' ? '#f59e0b33' : '#3b82f633',
                color: type === 'main' ? '#f87171' : type === 'quest' ? '#fbbf24' : '#60a5fa',
                border: `1px solid ${type === 'main' ? '#ef444455' : type === 'quest' ? '#f59e0b55' : '#3b82f655'}`
            };
            return <span style={style}>{type || '-'}</span>;
        }
    },
    { key: 'chapter', label: '章/時期' },
    { key: 'location', label: '場所' },
    { key: 'description', label: '概要' }
];

const CG_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'title', label: 'タイトル' },
    {
        key: 'category',
        label: 'カテゴリ',
        render: (cat: string) => (
            <span style={{
                ...tagStyle,
                backgroundColor: cat === 'cg' ? '#f472b633' : '#60a5fa33',
                color: cat === 'cg' ? '#fbcfe8' : '#bfdbfe',
                border: `1px solid ${cat === 'cg' ? '#f472b655' : '#60a5fa55'}`
            }}>
                {cat}
            </span>
        )
    },
    {
        key: 'tags',
        label: 'タグ',
        render: (tags: string[]) => (
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {(tags || []).map((tag) => (
                    <span key={tag} style={{
                        ...tagStyle,
                        backgroundColor: '#ffffff11',
                        color: '#94a3b8',
                        border: '1px solid #ffffff22'
                    }}>
                        {tag}
                    </span>
                ))}
            </div>
        )
    },
    { key: 'description', label: '説明' }
];

const CHARACTER_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: '名前' },
    { key: 'description', label: '説明' },
    {
        key: 'defaultTags',
        label: 'タグ',
        render: (tags: string[]) => (
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {(tags || []).map((tag, i) => (
                    <span
                        key={tag}
                        style={{
                            ...tagStyle,
                            backgroundColor: ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'][i % 5] + '33',
                            color: ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f87171'][i % 5],
                            border: `1px solid ${['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'][i % 5]}55`
                        }}
                    >
                        {tag}
                    </span>
                ))}
            </div>
        )
    }
];

const ENEMY_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: '名前' },
    { key: 'description', label: '説明' },
    {
        key: 'stats',
        label: 'ステータス',
        render: (stats: any, _item: any) => {
            if (!stats) return <span style={{ fontSize: '11px', color: '#64748b' }}>-</span>;
            return (
                <div style={{ display: 'flex', gap: '8px', fontSize: '11px' }}>
                    <span style={{ color: '#ef4444' }}>HP:{stats?.hp ?? 0}</span>
                    <span style={{ color: '#3b82f6' }}>MP:{stats?.mp ?? 0}</span>
                </div>
            );
        }
    }
];

const NPC_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: '名前' },
    {
        key: 'role',
        label: '役割',
        render: (role: string) => (
            <span style={{
                ...tagStyle,
                backgroundColor: '#8b5cf633',
                color: '#a78bfa',
                border: '1px solid #8b5cf655'
            }}>
                {role || '-'}
            </span>
        )
    },
    {
        key: 'location',
        label: '場所',
        render: (location: string) => (
            <span style={{
                ...tagStyle,
                backgroundColor: '#10b98133',
                color: '#34d399',
                border: '1px solid #10b98155'
            }}>
                📍 {location || '-'}
            </span>
        )
    },
    { key: 'dict', label: '説明' }
];

const PLACE_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: '地名' },
    {
        key: 'region',
        label: '地域',
        render: (region: string) => (
            <span style={{
                ...tagStyle,
                backgroundColor: '#f59e0b33',
                color: '#fbbf24',
                border: '1px solid #f59e0b55'
            }}>
                {region || '-'}
            </span>
        )
    },
    { key: 'description', label: '説明' }
];

const ITEM_COLUMNS: TableColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: '名前' },
    {
        key: 'category',
        label: 'カテゴリ',
        render: (category: string) => {
            const colors: Record<string, { bg: string; text: string }> = {
                '回復': { bg: '#10b98133', text: '#34d399' },
                '素材': { bg: '#f59e0b33', text: '#fbbf24' },
                '装備': { bg: '#3b82f633', text: '#60a5fa' },
                '重要': { bg: '#ef444433', text: '#f87171' },
            };
            const c = colors[category] || { bg: '#64748b33', text: '#94a3b8' };
            return (
                <span style={{
                    ...tagStyle,
                    backgroundColor: c.bg,
                    color: c.text,
                    border: `1px solid ${c.text}55`
                }}>
                    {category || '-'}
                </span>
            );
        }
    },
    {
        key: 'price',
        label: '価格',
        render: (price: number) => (
            <span style={{ color: '#fbbf24', fontWeight: 500 }}>
                💰 {price?.toLocaleString() || 0}
            </span>
        )
    },
    { key: 'description', label: '説明' }
];

// Tab Types
type PrimaryTab = 'item' | 'equipment' | 'skill' | 'ability' | 'story' | 'library' | 'sound' | 'keymap' | 'studio' | 'settings' | 'report';
type SecondaryTab = 'place' | 'character' | 'npc' | 'enemy' | 'item_dict' | 'event' | 'cg' | 'sound_db';
type SettingsTab = 'sound_settings' | 'screen_settings' | 'key_settings';

export function CollectionScreen() {
    const setScreen = useGameStore((state) => state.setScreen);
    const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('library');
    const [secondaryTab, setSecondaryTab] = useState<SecondaryTab>('character');
    const [settingsTab, setSettingsTab] = useState<SettingsTab>('sound_settings');
    const { viewMode, setViewMode } = useViewMode('list');

    // Auto-switch to 'custom' view for Character tab
    useEffect(() => {
        if (secondaryTab === 'character') {
            setViewMode('custom');
        } else if (secondaryTab === 'sound_db') {
            // Optional: Default to list for Sound DB, or custom if preferred. 
            // Leaving as current user preference or default 'list'.
        } else {
            if (viewMode === 'custom') setViewMode('list');
        }
    }, [secondaryTab]);

    // Data selector
    const getData = () => {
        if (primaryTab === 'library') {
            switch (secondaryTab) {
                case 'character': return characterData.characters || []; // Handle array wrapper
                case 'enemy': return enemyData.enemies || [];
                case 'npc': return npcData.npcs || [];
                case 'place': return backgroundData.locations || [];
                case 'item_dict': return itemData.items || [];
                case 'sound_db':
                    // Merge BGM and SE data with 'type'
                    const bgmList = (bgmData.bgm || []).map((item: any) => ({ ...item, type: 'BGM' }));
                    const seList = (seData.se || []).map((item: any) => ({ ...item, type: 'SE' }));
                    return [...bgmList, ...seList];
                default: return [];
            }
        }
        return [];
    };

    const getColumns = () => {
        switch (secondaryTab) {
            case 'character': return CHARACTER_COLUMNS;
            case 'enemy': return ENEMY_COLUMNS;
            case 'npc': return NPC_COLUMNS;
            case 'place': return PLACE_COLUMNS;
            case 'item_dict': return ITEM_COLUMNS;
            case 'sound_db': return SOUND_COLUMNS;
            default: return [];
        }
    };

    const currentData = getData();
    const currentColumns = getColumns();

    const primaryTabs: { id: PrimaryTab; label: string }[] = [
        { id: 'item', label: 'アイテム' },
        { id: 'equipment', label: '装備' },
        { id: 'skill', label: 'スキル' },
        { id: 'ability', label: '能力' },
        { id: 'story', label: 'ストーリー' },
        { id: 'library', label: 'ライブラリー' },
        { id: 'sound', label: '音' },
        { id: 'keymap', label: 'キーマップ' },
        { id: 'studio', label: '工房' },
        { id: 'settings', label: '設定' },
        { id: 'report', label: 'レポート' },
    ];

    const settingsTabs: { id: SettingsTab; label: string }[] = [
        { id: 'sound_settings', label: 'サウンド' },
        { id: 'screen_settings', label: '画面' },
        { id: 'key_settings', label: 'キー設定' },
    ];

    const secondaryTabs: { id: SecondaryTab; label: string }[] = [
        { id: 'place', label: '地名辞典' },
        { id: 'character', label: 'キャラクター図鑑' },
        { id: 'npc', label: 'NPC図鑑' },
        { id: 'enemy', label: 'エネミー図鑑' },
        { id: 'item_dict', label: 'アイテム図鑑' },
        { id: 'event', label: 'イベントDB' },
        { id: 'cg', label: 'CG・ギャラリー' },
        { id: 'sound_db', label: 'サウンド図鑑' }
    ];

    return (
        <div className="collection-screen">
            {/* Navigation Header */}
            <nav>
                {/* Primary Navigation */}
                <div className="collection-nav-primary">
                    {primaryTabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setPrimaryTab(tab.id)}
                            className={`nav-item-primary ${primaryTab === tab.id ? 'active' : ''}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                    <div className="back-button-container" style={{ marginLeft: 'auto' }}>
                        <button onClick={() => setScreen('TITLE')} className="back-button">
                            Titleへ戻る
                        </button>
                    </div>
                </div>

                {/* Secondary Navigation */}
                {primaryTab === 'library' && (
                    <div className="collection-nav-secondary">
                        {secondaryTabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setSecondaryTab(tab.id)}
                                className={`nav-item-secondary ${secondaryTab === tab.id ? 'active' : 'inactive'}`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                )}

                {/* Settings Sub-tabs */}
                {primaryTab === 'settings' && (
                    <div className="collection-nav-secondary">
                        {settingsTabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setSettingsTab(tab.id)}
                                className={`nav-item-secondary ${settingsTab === tab.id ? 'active' : 'inactive'}`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                )}
            </nav>

            {/* Main Content Area */}
            <main className="collection-content">
                {/* Render Studio Screen directly if selected */}
                {primaryTab === 'studio' ? (
                    <StudioScreen />
                ) : (
                    <>
                        {/* Normal Collection Content */}
                        <div className="collection-header">
                            <h2 className="collection-title">
                                {primaryTab === 'library'
                                    ? secondaryTabs.find(t => t.id === secondaryTab)?.label
                                    : primaryTabs.find(t => t.id === primaryTab)?.label}
                            </h2>
                            {primaryTab === 'library' && (
                                <ViewSwitcher currentView={viewMode} onViewChange={setViewMode as any} />
                            )}
                        </div>

                        {/* Content switching logic */}
                        {primaryTab === 'library' ? (
                            <div className="collection-view-container">
                                {viewMode === 'list' && <TableView data={currentData} columns={currentColumns} />}
                                {viewMode === 'gallery' && <GalleryView data={currentData} />}
                                {viewMode === 'kanban' && <KanbanView data={currentData} />}
                                {viewMode === 'custom' && (
                                    // Custom "Detail" View Switcher logic
                                    (() => {
                                        switch (secondaryTab) {
                                            case 'character':
                                                return <CharacterDetailView data={currentData as any[]} />;
                                            case 'npc':
                                                return <NPCDetailView data={currentData as any[]} />;
                                            case 'enemy':
                                                return <EnemyDetailView data={currentData as any[]} />;
                                            case 'place':
                                                return <BackgroundDetailView data={currentData as any[]} />;
                                            case 'item_dict':
                                                return <TableView data={currentData as any[]} columns={ITEM_COLUMNS} />;
                                            case 'sound_db':
                                                return <BGMPlayerView />;
                                            default:
                                                return <div className="p-4 text-gray-500">このカテゴリの詳細表示は未実装です</div>;
                                        }
                                    })()
                                )}
                            </div>
                        ) : primaryTab !== 'sound' ? (
                            <div className="p-8 text-center text-gray-500">
                                <p>準備中...</p>
                            </div>
                        ) : null}
                    </>
                )}

                {/* Render Sound/BGM Screen */}
                {primaryTab === 'sound' && (
                    <BGMPlayerView />
                )}

                {/* Render Story Screen */}
                {primaryTab === 'story' && (
                    <StoryView />
                )}

                {/* Render Settings Screen */}
                {primaryTab === 'settings' && (
                    <div className="p-4">
                        {settingsTab === 'sound_settings' && <SoundSettingsView />}
                        {settingsTab === 'screen_settings' && <ScreenSettingsView />}
                        {settingsTab === 'key_settings' && <KeyConfigView />}
                    </div>
                )}

                {/* Render Report Screen */}
                {primaryTab === 'report' && (
                    <ReportView />
                )}
            </main>
        </div>
    );
}

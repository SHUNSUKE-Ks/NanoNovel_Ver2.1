// ============================================
// NanoNovel - API Battle Screen
// BS01 API連携バトル（テスト用）
// ============================================

import { useState, useCallback, useEffect, useRef } from 'react';
import { useGameStore } from '@/core/stores/gameStore';
import './ApiBattleScreen.css';

// BS01 API base URL
const API_BASE = 'http://localhost:3000/api/bs01';

// Types from API response
interface ApiMonster {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    at: number;
    df: number;
    speed: number;
    image: string;
}

interface ApiScene {
    name: string;
    bg: string;
}

interface ApiCommand {
    id: string;
    name: string;
    type: string;
    effect: Record<string, unknown>;
}

interface ApiStartResponse {
    status: string;
    monster: ApiMonster;
    scene: ApiScene;
    commands: ApiCommand[];
}

interface ApiActionResponse {
    damage?: number;
    message: string;
    remainingHp?: number;
    isDefeated?: boolean;
    fled?: boolean;
    reward?: {
        gold: number;
        item: string;
    };
    error?: string;
}

interface BattleLog {
    message: string;
    type: 'damage' | 'heal' | 'info' | 'system';
}

type ConnectionStatus = 'connecting' | 'connected' | 'error';
type BattlePhase = 'loading' | 'ready' | 'player' | 'processing' | 'victory' | 'fled' | 'error';

export function ApiBattleScreen() {
    const setScreen = useGameStore((state) => state.setScreen);
    const addGold = useGameStore((state) => state.addGold);

    // State
    const [phase, setPhase] = useState<BattlePhase>('loading');
    const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
    const [monster, setMonster] = useState<ApiMonster | null>(null);
    const [scene, setScene] = useState<ApiScene | null>(null);
    const [commands, setCommands] = useState<ApiCommand[]>([]);
    const [logs, setLogs] = useState<BattleLog[]>([]);
    const [lastMessage, setLastMessage] = useState('');
    const [reward, setReward] = useState<{ gold: number; item: string } | null>(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [isHit, setIsHit] = useState(false);
    const [turn, setTurn] = useState(0);
    const logEndRef = useRef<HTMLDivElement>(null);

    // Auto scroll log
    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    // Add log entry
    const addLog = useCallback((message: string, type: BattleLog['type'] = 'info') => {
        setLogs(prev => [...prev.slice(-14), { message, type }]);
    }, []);

    // Health check & start battle on mount
    useEffect(() => {
        let cancelled = false;

        const initBattle = async () => {
            try {
                // Step 1: Health check
                addLog('サーバーに接続中...', 'system');
                const healthRes = await fetch(`${API_BASE}/health`);
                if (!healthRes.ok) throw new Error('Health check failed');

                if (cancelled) return;
                setConnectionStatus('connected');
                addLog('✓ サーバー接続OK', 'system');

                // Step 2: Start battle
                addLog('バトルを開始します...', 'system');
                const startRes = await fetch(`${API_BASE}/start`);
                if (!startRes.ok) throw new Error('Battle start failed');

                const data: ApiStartResponse = await startRes.json();
                if (cancelled) return;

                setMonster(data.monster);
                setScene(data.scene);
                setCommands(data.commands);
                setTurn(1);
                setPhase('player');

                addLog(`${data.monster.name}が現れた！`, 'info');
                addLog(`シーン: ${data.scene.name}`, 'system');
                setLastMessage(`${data.monster.name}が現れた！`);
            } catch (err) {
                if (cancelled) return;
                setConnectionStatus('error');
                setPhase('error');
                setErrorMessage(
                    `APIサーバーに接続できません。\nBS01 API Server (localhost:3000) が起動しているか確認してください。`
                );
                addLog('✗ サーバー接続失敗', 'system');
            }
        };

        initBattle();
        return () => { cancelled = true; };
    }, [addLog]);

    // Execute command
    const executeCommand = useCallback(async (commandId: string) => {
        if (phase !== 'player' || !monster) return;

        setPhase('processing');
        const cmd = commands.find(c => c.id === commandId);
        addLog(`→ ${cmd?.name || commandId}を選択`, 'info');

        try {
            const res = await fetch(`${API_BASE}/action`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ commandId }),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.error || `HTTP ${res.status}`);
            }

            const result: ApiActionResponse = await res.json();

            // Update message
            setLastMessage(result.message);

            // Handle flee
            if (result.fled) {
                addLog(result.message, 'info');
                setPhase('fled');
                return;
            }

            // Handle damage
            if (result.damage !== undefined) {
                addLog(result.message, 'damage');

                // Trigger hit animation
                setIsHit(true);
                setTimeout(() => setIsHit(false), 400);

                // Update monster HP
                if (result.remainingHp !== undefined) {
                    setMonster(prev => prev ? {
                        ...prev,
                        hp: result.remainingHp!,
                    } : null);
                }

                // Check defeat
                if (result.isDefeated) {
                    addLog(`${monster.name}を倒した！`, 'info');
                    if (result.reward) {
                        setReward(result.reward);
                        addLog(`報酬: ${result.reward.gold}G / ${result.reward.item}`, 'system');
                        addGold(result.reward.gold);
                    }
                    setPhase('victory');
                    return;
                }
            }

            // Failed flee
            if (result.damage === 0 && !result.fled) {
                addLog(result.message, 'info');
            }

            // Next turn
            setTurn(prev => prev + 1);
            setPhase('player');
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unknown error';
            addLog(`エラー: ${msg}`, 'system');
            setLastMessage(`通信エラー: ${msg}`);
            setPhase('player');
        }
    }, [phase, monster, commands, addLog, addGold]);

    // Handle battle end
    const handleBattleEnd = () => {
        setScreen('NOVEL');
    };

    // Handle back to title (from error)
    const handleBackToTitle = () => {
        setScreen('TITLE');
    };

    // Retry connection
    const handleRetry = () => {
        setPhase('loading');
        setConnectionStatus('connecting');
        setLogs([]);
        setErrorMessage('');
        // Trigger re-mount by resetting state
        window.location.reload();
    };

    // HP bar class
    const getHpClass = () => {
        if (!monster) return '';
        const ratio = monster.hp / monster.maxHp;
        if (ratio <= 0.2) return 'critical';
        if (ratio <= 0.5) return 'low';
        return '';
    };

    // ============================
    // Render
    // ============================

    // Loading state
    if (phase === 'loading') {
        return (
            <div className="api-battle-screen">
                <div className="api-status-bar">
                    <div className={`api-status-dot ${connectionStatus}`} />
                    <span className="api-status-text">BS01 API Server</span>
                    <span className="api-status-label">API TEST</span>
                </div>
                <div className="api-battle-loading">
                    <div className="api-battle-spinner" />
                    <div className="api-battle-loading-text">APIサーバーに接続中...</div>
                </div>
            </div>
        );
    }

    // Error state
    if (phase === 'error') {
        return (
            <div className="api-battle-screen">
                <div className="api-status-bar">
                    <div className="api-status-dot error" />
                    <span className="api-status-text">接続失敗</span>
                    <span className="api-status-label">API TEST</span>
                </div>
                <div className="api-battle-error">
                    <h3>⚠ 接続エラー</h3>
                    <p>{errorMessage}</p>
                    <button onClick={handleRetry}>再接続</button>
                    <button onClick={handleBackToTitle}>タイトルへ戻る</button>
                </div>
            </div>
        );
    }

    return (
        <div className="api-battle-screen">
            {/* Connection Status Bar */}
            <div className="api-status-bar">
                <div className={`api-status-dot ${connectionStatus}`} />
                <span className="api-status-text">
                    {connectionStatus === 'connected' ? 'BS01 API 接続中' : 'BS01 API'}
                </span>
                <span className="api-status-label">API TEST</span>
            </div>

            {/* Header */}
            <header className="api-battle-header">
                <span className="api-battle-turn">Turn {turn}</span>
                <span className="api-battle-turn">
                    {phase === 'player' ? 'コマンド？' : phase === 'processing' ? '処理中...' : ''}
                </span>
            </header>

            {/* Scene Background */}
            {scene?.bg && (
                <div className="api-battle-scene">
                    <div
                        className="api-battle-scene-bg"
                        dangerouslySetInnerHTML={{ __html: scene.bg }}
                    />
                </div>
            )}

            {/* Battle Log */}
            <div className="api-battle-log">
                {logs.map((log, i) => (
                    <div key={i} className={`api-battle-log-item api-battle-log-${log.type}`}>
                        {log.message}
                    </div>
                ))}
                <div ref={logEndRef} />
            </div>

            {/* Main Battle Area */}
            <main className="api-battle-main">
                {monster && (
                    <div className="api-battle-enemy-area">
                        {/* Monster Image (SVG inline) */}
                        <div
                            className={`api-battle-enemy-image ${isHit ? 'hit' : ''}`}
                            dangerouslySetInnerHTML={{ __html: monster.image }}
                        />
                        <h3 className="api-battle-enemy-name">{monster.name}</h3>
                        {/* HP Bar */}
                        <div className="api-battle-hp-bar">
                            <div
                                className={`api-battle-hp-fill ${getHpClass()}`}
                                style={{ width: `${(monster.hp / monster.maxHp) * 100}%` }}
                            />
                            <span className="api-battle-hp-text">
                                {monster.hp} / {monster.maxHp}
                            </span>
                        </div>
                    </div>
                )}
            </main>

            {/* Last Action Message */}
            {lastMessage && (
                <div className="api-battle-message">{lastMessage}</div>
            )}

            {/* Command Buttons */}
            <div className="api-battle-actions">
                {commands.map(cmd => (
                    <button
                        key={cmd.id}
                        className="api-battle-cmd-btn"
                        onClick={() => executeCommand(cmd.id)}
                        disabled={phase !== 'player'}
                    >
                        {cmd.name}
                        <span className="cmd-type">{cmd.type}</span>
                    </button>
                ))}
            </div>

            {/* Victory Overlay */}
            {phase === 'victory' && (
                <div className="api-battle-result-overlay">
                    <div className="api-battle-result">
                        <h1 className="api-battle-result-title victory">VICTORY！</h1>
                        {reward && (
                            <div className="api-battle-result-rewards">
                                <p>💰 {reward.gold} ゴールド獲得</p>
                                <p>📦 {reward.item} を手に入れた！</p>
                            </div>
                        )}
                        <button className="api-battle-result-btn" onClick={handleBattleEnd}>
                            続ける
                        </button>
                    </div>
                </div>
            )}

            {/* Fled Overlay */}
            {phase === 'fled' && (
                <div className="api-battle-result-overlay">
                    <div className="api-battle-result">
                        <h1 className="api-battle-result-title fled">ESCAPED</h1>
                        <p style={{ color: '#a0aec0', marginBottom: '1.5rem' }}>
                            うまく逃げ切れた！
                        </p>
                        <button className="api-battle-result-btn" onClick={handleBattleEnd}>
                            続ける
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

import React, { useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Activity,
  Layers,
  Cpu,
  HardDrive,
  Shield,
  Zap,
} from 'lucide-react';
import { soundFx } from '../utils/soundFx';

interface HeroSectionProps {
  onSelectSend?: () => void;
  onSelectReceive?: () => void;
  peersCount?: number;
  openLinksCount?: number;
  signalingStatus?: 'CONNECTED' | 'DISCONNECTED' | 'CONNECTING';
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onSelectSend,
  onSelectReceive,
  peersCount = 0,
  openLinksCount = 0,
  signalingStatus = 'DISCONNECTED',
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * -14;
    setTilt({ x: nx, y: ny });
  };

  return (
    <section className="hyperlink-hero-deck" aria-label="Nexora System Overview">
      <div className="hyperlink-hero-grid">
        {/* Left Column: Mission Briefing, Typography & Telemetry */}
        <div className="hero-left-column">
          <div className="hero-eyebrow-wrap">
            <div className="bauhaus-red-line" />
            <span className="hero-eyebrow-text">CYBER-OBSIDIAN P2P STUDIO // ZERO-RAM STREAMING</span>
          </div>

          <h1 className="hero-headline">
            STREAM.<br />
            <span className="headline-blue">DIRECT.</span><br />
            FAST.
          </h1>

          <p className="hero-lead-text">
            Direct browser-to-browser file streaming over encrypted WebRTC DataChannels. Multi-gigabyte payloads move slice-by-slice with credit-window backpressure and Web Worker SHA-256 verification—never touching cloud storage.
          </p>

          <div className="hero-status-row">
            <div className="ping-beacon">
              <span
                className="beacon-ping"
                style={{
                  backgroundColor:
                    signalingStatus === 'CONNECTED' ? 'var(--accent-green)' : 'var(--accent-amber)',
                }}
              />
              <span
                className="beacon-dot"
                style={{
                  backgroundColor:
                    signalingStatus === 'CONNECTED' ? 'var(--accent-green)' : 'var(--accent-amber)',
                  boxShadow:
                    signalingStatus === 'CONNECTED'
                      ? '0 0 10px var(--accent-green)'
                      : '0 0 10px var(--accent-amber)',
                }}
              />
            </div>
            <span className="beacon-text">
              Mesh {signalingStatus} &bull; {peersCount} peer{peersCount === 1 ? '' : 's'} discovered &bull;{' '}
              {openLinksCount} direct DataChannel{openLinksCount === 1 ? '' : 's'}
            </span>
          </div>

          {/* Real-time Memory & Mesh Telemetry HUD */}
          <div className="hero-telemetry-card">
            <div className="hud-bench-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={15} style={{ color: 'var(--accent-cyan)' }} />
                <span className="hud-bench-title">V8 HEAP CONSUMPTION TELEMETRY</span>
              </div>
              <span className="hud-bench-badge">BOUNDED O(1) RAM</span>
            </div>

            <div className="hud-bench-rows">
              <div className="bench-row traditional">
                <div className="bench-row-info">
                  <span className="bench-label">Buffered Cloud Upload (50GB File)</span>
                  <span className="bench-val text-red">4.8 GB RAM &bull; Tab Crash Risk (OOM)</span>
                </div>
                <div className="bench-bar-track">
                  <div className="bench-bar-fill bg-bauhaus-red" style={{ width: '92%' }} />
                </div>
              </div>

              <div className="bench-row hyperx">
                <div className="bench-row-info">
                  <span className="bench-label">Nexora Streamer (64 KB + Credit Window)</span>
                  <span className="bench-val text-blue">~15 MB Heap &bull; Flatline Resilient</span>
                </div>
                <div className="bench-bar-track">
                  <div className="bench-bar-fill bg-bauhaus-blue" style={{ width: '11%' }} />
                </div>
              </div>
            </div>

            {/* Micro Metrics Grid */}
            <div className="hud-micro-grid">
              <div className="hud-micro-cell">
                <Layers size={14} style={{ color: 'var(--accent-cyan)' }} />
                <span>Slice: <strong>64 KB</strong></span>
              </div>
              <div className="hud-micro-cell">
                <Cpu size={14} style={{ color: 'var(--accent-violet)' }} />
                <span>Window: <strong>32 ch</strong></span>
              </div>
              <div className="hud-micro-cell">
                <HardDrive size={14} style={{ color: 'var(--accent-green)' }} />
                <span>Store: <strong>IDB + FSA</strong></span>
              </div>
              <div className="hud-micro-cell">
                <Shield size={14} style={{ color: 'var(--accent-magenta)' }} />
                <span>Seal: <strong>Worker SHA</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive P2P Plasma Core & Split Action Launchpads */}
        <div className="hero-right-column">
          <div
            className="sculpture-stage"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          >
            {/* Ambient SVG Beam Lattice */}
            <svg
              aria-hidden="true"
              viewBox="0 0 360 220"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                opacity: 0.55,
                pointerEvents: 'none',
              }}
            >
              <defs>
                <linearGradient id="beamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.1" />
                  <stop offset="50%" stopColor="#a855f7" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#ec4899" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <line
                x1="20"
                y1="110"
                x2="340"
                y2="110"
                stroke="url(#beamGrad)"
                strokeWidth="1.5"
                strokeDasharray="6 6"
                style={{ animation: 'packetStream 1.4s linear infinite' }}
              />
              <path
                d="M 40 50 Q 180 110 320 170"
                fill="none"
                stroke="rgba(34, 211, 238, 0.25)"
                strokeWidth="1"
                strokeDasharray="4 6"
                style={{ animation: 'packetStream 2.2s linear infinite' }}
              />
              <path
                d="M 40 170 Q 180 110 320 50"
                fill="none"
                stroke="rgba(236, 72, 153, 0.25)"
                strokeWidth="1"
                strokeDasharray="4 6"
                style={{ animation: 'packetStream 2.6s linear infinite reverse' }}
              />
            </svg>

            {/* 3D Tilt Orbital Reactor */}
            <div
              className="mesh-orb-ring"
              style={{
                transform: `perspective(800px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
                transition: 'transform 0.22s ease-out',
              }}
            >
              <div className="orb-ring-outer">
                <span className="orb-satellite" />
              </div>
              <div className="orb-ring-mid">
                <span className="orb-satellite-violet" />
              </div>
              <div className="orb-core">
                <Zap size={28} strokeWidth={2.5} />
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.14em',
                    marginTop: '0.25rem',
                    opacity: 0.9,
                  }}
                >
                  {openLinksCount > 0 ? `${openLinksCount} ACTIVE` : 'P2P CORE'}
                </span>
              </div>
            </div>

            <div
              style={{
                marginTop: '1rem',
                fontSize: '0.7rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              {openLinksCount > 0
                ? '⚡ Direct Peer Tunnel Locked & Ready'
                : 'Awaiting Peer Handshake in Room'}
            </div>
          </div>

          {/* Launchpad Tiles: SEND & RECEIVE */}
          <div className="hero-action-grid">
            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onSelectSend?.();
              }}
              className="action-tile action-tile-send"
              id="hero-action-send"
              aria-label="Send File Drag and Drop"
            >
              <div className="action-tile-overlay" />
              <ArrowUpRight size={42} className="action-tile-icon" color="#22d3ee" />
              <div className="action-tile-text">
                <span className="action-title">SEND</span>
                <span className="action-sub">Stream Any File</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playTap();
                onSelectReceive?.();
              }}
              className="action-tile action-tile-receive"
              id="hero-action-receive"
              aria-label="Receive File Enter Code"
            >
              <div className="action-tile-overlay" />
              <ArrowDownLeft size={42} className="action-tile-icon" color="#e879f9" />
              <div className="action-tile-text">
                <span className="action-title">RECEIVE</span>
                <span className="action-sub">Enter Room Code</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

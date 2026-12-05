import React from 'react';
import { Layers, HardDrive, Radio, ShieldCheck } from 'lucide-react';

export const ArchitecturePillars: React.FC = () => {
  const pillars = [
    {
      icon: <Layers size={26} color="#ffffff" />,
      colorClass: 'bg-bauhaus-blue',
      lineClass: 'line-bauhaus-blue',
      phase: 'Credit-Window Flow',
      title: 'Zero-RAM Chunk Engine',
      description:
        'Large files stream sequentially in 64 KB SCTP-safe slices. Credit-window backpressure and capped concurrent disk writes keep browser tab heap memory completely flat.',
      tech: '64 KB Slices + Sliding Window',
    },
    {
      icon: <Radio size={26} color="#ffffff" />,
      colorClass: 'bg-bauhaus-yellow',
      lineClass: 'line-bauhaus-yellow',
      phase: 'WebRTC Mesh',
      title: 'Direct P2P Transport',
      description:
        'Binary chunks travel directly browser-to-browser over encrypted DataChannels. Node.js WebSocket signaling negotiates ICE & TURN without ever storing bulk payloads.',
      tech: 'STUN/TURN + RTCDataChannel',
    },
    {
      icon: <ShieldCheck size={26} color="#ffffff" />,
      colorClass: 'bg-bauhaus-red',
      lineClass: 'line-bauhaus-red',
      phase: 'Web Worker Crypto',
      title: 'End-to-End Sealed',
      description:
        'Optional AES-256-GCM encryption seals every chunk with fresh 12-byte IVs, paired with non-blocking Web Worker SHA-256 verification and bitmask auto-resume.',
      tech: 'AES-256-GCM + Worker SHA-256',
    },
    {
      icon: <HardDrive size={26} color="#ffffff" />,
      colorClass: 'bg-accent-green',
      lineClass: 'line-accent-green',
      phase: 'Durable Storage',
      title: 'IndexedDB + Disk Stream',
      description:
        'Incoming chunks flush straight to IndexedDB and stream to disk via File System Access API (or OPFS), avoiding multi-gigabyte in-memory Blob crashes.',
      tech: 'IndexedDB + File System API',
    },
  ];

  return (
    <section className="architecture-pillars-section" aria-labelledby="pillars-title">
      <div className="pillars-header-row">
        <div>
          <div className="pillars-kicker">
            <span className="bauhaus-red-line" />
            <span className="kicker-text">CORE ENGINEERING STACK</span>
          </div>
          <h2 id="pillars-title" className="pillars-headline">
            Architectural Foundations
          </h2>
        </div>

        <p className="pillars-subtext">
          Engineered for multi-gigabyte throughput, deterministic integrity verification, and resilient reconnect recovery.
        </p>
      </div>

      <div className="pillars-grid">
        {pillars.map((p, idx) => (
          <div key={idx} className="pillar-tile">
            <div className={`pillar-badge-circle ${p.colorClass}`}>
              {p.icon}
            </div>

            <div className="pillar-phase-tag">{p.phase}</div>
            <h3 className="pillar-title-text">{p.title}</h3>
            <p className="pillar-desc-text">{p.description}</p>
            <div className="pillar-tech-tag">{p.tech}</div>

            <div className={`pillar-expand-bar ${p.lineClass}`} />
          </div>
        ))}
      </div>
    </section>
  );
};

'use client';

import { memo, useState } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';

export interface ConceptNodeData {
  title: string;
  shortDescription: string;
}

// Inline styles are required here — avoids Tailwind / ReactFlow class-order conflicts.
function ConceptNode({ data, selected }: NodeProps<ConceptNodeData>) {
  const [hovered, setHovered] = useState(false);

  const isActive = selected || hovered;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: 236,
        borderRadius: 14,
        overflow: 'hidden',
        background: selected
          ? 'linear-gradient(160deg, #f0fdfa 0%, #ffffff 55%)'
          : '#FFFFFF',
        border: `1.5px solid ${selected ? '#0D9488' : hovered ? '#CBCAC7' : '#E7E5E4'}`,
        boxShadow: selected
          ? '0 0 0 4px rgba(13,148,136,0.15), 0 12px 32px rgba(13,148,136,0.14), 0 2px 8px rgba(0,0,0,0.05)'
          : hovered
          ? '0 6px 20px rgba(0,0,0,0.09), 0 2px 6px rgba(0,0,0,0.05)'
          : '0 2px 6px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        transform: selected ? 'scale(1.03)' : hovered ? 'scale(1.015)' : 'scale(1)',
        transition: 'box-shadow 0.22s cubic-bezier(0.22,0.61,0.36,1), border-color 0.22s, transform 0.22s cubic-bezier(0.22,0.61,0.36,1), background 0.22s',
        cursor: 'pointer',
        userSelect: 'none',
        position: 'relative',
      }}
    >
      {/* Top accent bar — animated gradient on selection */}
      <div
        style={{
          height: 4,
          background: selected
            ? 'linear-gradient(90deg, #0D9488 0%, #14B8A6 60%, #5eead4 100%)'
            : hovered
            ? 'linear-gradient(90deg, #D6D3D1 0%, #E7E5E4 100%)'
            : 'linear-gradient(90deg, #E7E5E4 0%, #F0EFED 100%)',
          transition: 'background 0.3s ease',
        }}
      />

      {/* Source handle (top) */}
      <Handle
        type="target"
        position={Position.Top}
        style={{
          background: selected ? '#0D9488' : '#C4C0BB',
          width: 9,
          height: 9,
          border: '2.5px solid #ffffff',
          top: -1,
          transition: 'background 0.2s',
          boxShadow: selected ? '0 0 0 2px rgba(13,148,136,0.3)' : 'none',
        }}
      />

      {/* Content area */}
      <div style={{ padding: '10px 13px 12px' }}>
        {/* Type row */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 5,
          marginBottom: 7,
        }}>
          {/* Pulsing dot */}
          <div style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: selected ? '#0D9488' : '#C4C0BB',
            transition: 'background 0.25s',
            flexShrink: 0,
            boxShadow: selected ? '0 0 0 3px rgba(13,148,136,0.2)' : 'none',
          }} />
          <span style={{
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: '0.11em',
            textTransform: 'uppercase',
            color: selected ? '#0D9488' : '#A8A29E',
            fontFamily: 'var(--font-jakarta), sans-serif',
            transition: 'color 0.25s',
          }}>
            Concept
          </span>
        </div>

        {/* Title */}
        <p style={{
          fontFamily: 'var(--font-fraunces), serif',
          fontSize: 14,
          fontWeight: 600,
          color: selected ? '#0C4A3E' : '#1C1917',
          lineHeight: 1.25,
          marginBottom: 5,
          transition: 'color 0.2s',
        }}>
          {data.title}
        </p>

        {/* Description */}
        <p style={{
          fontFamily: 'var(--font-jakarta), sans-serif',
          fontSize: 11,
          color: selected ? '#5C7A75' : '#78716C',
          lineHeight: 1.5,
          margin: 0,
          transition: 'color 0.2s',
        }}>
          {data.shortDescription}
        </p>

        {/* "Tap to explore" hint — only on selection */}
        {selected && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px solid rgba(13,148,136,0.12)',
          }}>
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#0D9488" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
            <span style={{
              fontSize: 9,
              color: '#0D9488',
              fontFamily: 'var(--font-jakarta), sans-serif',
              fontWeight: 600,
              letterSpacing: '0.04em',
            }}>
              See explanation →
            </span>
          </div>
        )}
      </div>

      {/* Bottom handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          background: selected ? '#0D9488' : '#C4C0BB',
          width: 9,
          height: 9,
          border: '2.5px solid #ffffff',
          bottom: -1,
          transition: 'background 0.2s',
          boxShadow: selected ? '0 0 0 2px rgba(13,148,136,0.3)' : 'none',
        }}
      />
    </div>
  );
}

export default memo(ConceptNode);

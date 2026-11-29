/* eslint-disable react-refresh/only-export-components */
import { ImageResponse } from 'next/og';

export const alt = 'Nerdlyy — an interactive learning platform for Physics, Mathematics, and Computer Science';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '66px 78px',
          background: 'linear-gradient(135deg, #f8faff 0%, #eaf0fb 54%, #dfe9fa 100%)',
          color: '#17213a',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#17213a',
              color: '#ffffff',
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            N
          </div>
          <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-1.5px' }}>NERDLYY</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 930 }}>
          <div style={{ fontSize: 65, lineHeight: 1.08, fontWeight: 800, letterSpacing: '-2.6px' }}>
            A classroom for ideas that deserve a better explanation.
          </div>
          <div style={{ fontSize: 27, color: '#52617c', lineHeight: 1.35 }}>
            Learn Physics, Mathematics, and Computer Science through interaction.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {['Visual lessons', 'Interactive labs', 'Python practice'].map((label) => (
            <div
              key={label}
              style={{
                display: 'flex',
                border: '1px solid #c6d2e8',
                background: 'rgba(255,255,255,0.72)',
                padding: '12px 20px',
                borderRadius: 999,
                fontSize: 20,
                color: '#293b5e',
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}

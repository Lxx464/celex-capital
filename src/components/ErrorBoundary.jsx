import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { err: null };
  }
  static getDerivedStateFromError(e) { return { err: e }; }
  render() {
    if (this.state.err) {
      return (
        <div style={{ color: 'var(--text-primary)', padding: '32px 20px', fontFamily: 'monospace', fontSize: '12px', background: 'var(--bg-base)', minHeight: '100vh' }}>
          <div style={{ fontSize: '18px', marginBottom: '16px', color: 'var(--down)' }}>⚠ Render Error</div>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', opacity: 0.8, fontSize: '11px' }}>{String(this.state.err)}</pre>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', opacity: 0.5, fontSize: '10px', marginTop: 12 }}>{this.state.err?.stack || ''}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main id="main" className="main">
        <section className="section">
          <div className="empty-state" role="alert">
            <div className="empty-pixel" aria-hidden="true">
              <span className="empty-pixel-dot" />
            </div>
            <div className="empty-copy">
              <h3>Something went wrong</h3>
              <p>Please reload the page and try again.</p>
              <a className="text-link" href="/">Reload page</a>
            </div>
          </div>
        </section>
      </main>
    );
  }
}

import { Component, type ReactNode } from "react";
import { LoadError } from "@/components/workspace";

export default class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="grid min-h-screen place-items-center p-4">
      <LoadError title="DevPulse could not display this page" retry={() => window.location.reload()} />
    </main>;
  }
}

import React, { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught React error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      
      return (
        <div className="p-6 bg-red-50 border border-red-200 rounded-xl m-4 flex items-start gap-4 shadow-sm">
            <div className="p-2 bg-red-100 rounded-lg text-red-600">
                <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
                <h3 className="text-lg font-bold text-red-900">Component Crashed</h3>
                <p className="text-sm text-red-700 mt-1 mb-3">A critical error occurred while rendering this interface. Please contact engineering.</p>
                <div className="bg-white/50 p-3 rounded-lg border border-red-100 text-xs font-mono text-red-800 overflow-auto max-w-full">
                    {this.state.error?.message}
                </div>
                <button 
                    onClick={() => this.setState({ hasError: false })}
                    className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                    Try Again
                </button>
            </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import { ConnectionStatus as Status } from '../services/websocket';

interface ConnectionStatusProps {
  status: Status;
}

function ConnectionStatus({ status }: ConnectionStatusProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return 'bg-success-500';
      case 'connecting':
      case 'reconnecting':
        return 'bg-warning-500';
      case 'disconnected':
        return 'bg-error-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'connected':
        return 'Connected';
      case 'connecting':
        return 'Connecting...';
      case 'reconnecting':
        return 'Reconnecting...';
      case 'disconnected':
        return 'Disconnected';
      default:
        return 'Unknown';
    }
  };

  return (
    <div className="flex items-center gap-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${getStatusColor()} ${status === 'connecting' || status === 'reconnecting' ? 'animate-pulse' : ''}`} />
      <span className="text-gray-600">{getStatusText()}</span>
    </div>
  );
}

export default ConnectionStatus;

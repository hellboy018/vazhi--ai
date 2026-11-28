import React from 'react';
import { TransitProvider, useTransit } from './context/TransitContext';
import { PassengerWorld } from './components/PassengerWorld';
import { DriverConsole } from './components/DriverConsole';
import { CommandCenter } from './components/CommandCenter';

const PortalRouter: React.FC = () => {
  const { activePortal } = useTransit();

  if (activePortal === 'driver') {
    return <DriverConsole />;
  }
  if (activePortal === 'command') {
    return <CommandCenter />;
  }
  return <PassengerWorld />;
};

export default function App() {
  return (
    <TransitProvider>
      <PortalRouter />
    </TransitProvider>
  );
}

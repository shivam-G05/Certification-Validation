import React, { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';

const Navbar = () => {
  const [account, setAccount] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isMetaMaskInstalled = () =>
    typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask;

  useEffect(() => {
    const checkIfWalletIsConnected = async () => {
      if (!isMetaMaskInstalled()) return;
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0) setAccount(accounts[0]);
      } catch (error) {
        console.error('Error checking wallet connection:', error);
      }
    };
    checkIfWalletIsConnected();
  }, []);

  const handleAccountsChanged = (accounts) => {
    setAccount(accounts.length === 0 ? null : accounts[0]);
  };

  const connectWallet = async () => {
    if (!isMetaMaskInstalled()) {
      setShowModal(true);
      return;
    }
    setIsConnecting(true);
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      setAccount(accounts[0]);
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.on('accountsChanged', handleAccountsChanged);
    } catch (error) {
      console.error('Error connecting to MetaMask:', error);
      alert(error.code === 4001
        ? 'Please connect to MetaMask to continue'
        : 'Error connecting to MetaMask. Please try again.');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    alert('To fully disconnect, please disconnect from the MetaMask extension');
  };

  const formatAddress = (a) => `${a.slice(0, 6)}...${a.slice(-4)}`;
  const close = () => setMenuOpen(false);

  return (
    <>
      <header className={`header ${menuOpen ? 'open' : ''}`}>
        <div className="header-inner">
          <Link to="/" className="brand" onClick={close}>Certi<span>Chain</span></Link>

          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
            {menuOpen ? 'Close' : 'Menu'}
          </button>

          <nav className="nav">
            <NavLink to="/" end onClick={close}>Home</NavLink>
            <NavLink to="/issue" onClick={close}>Issue</NavLink>
            <NavLink to="/verify" onClick={close}>Verify</NavLink>
            <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink>
          </nav>

          <div className="wallet">
            {account ? (
              <>
                <span className="wallet-address">{formatAddress(account)}</span>
                <button className="btn btn-ghost btn-small" onClick={disconnectWallet}>Disconnect</button>
              </>
            ) : (
              <button className="btn btn-small" onClick={connectWallet} disabled={isConnecting}>
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            )}
          </div>
        </div>
      </header>

      {showModal && (
        <div className="overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>MetaMask not found</h3>
            <p>Install the MetaMask browser extension, reload this page, then click "Connect Wallet".</p>
            <div className="actions">
              <a className="btn" href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">
                Install MetaMask
              </a>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;

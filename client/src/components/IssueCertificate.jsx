import React, { useState, useEffect, useCallback } from 'react';
import {
  uploadCertificate, issueCertificate, checkAuthorization,
  connectWallet, getCurrentAccount, getBalance
} from '../utils/api';
import AuthorizationBanner from './AuthorizationBanner';

const LOW_BALANCE = 0.0001;

const IssueCertificate = () => {
  const [formData, setFormData] = useState({ studentName: '', course: '', file: null });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const [userAddress, setUserAddress] = useState(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [owner, setOwner] = useState('');
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [balance, setBalance] = useState('0');

  const [toasts, setToasts] = useState([]);

  // Small toast system (replaces the old DOM-injected alerts)
  const showAlert = useCallback((type, title, message) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, title, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  const dismiss = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  const checkUserAuthorization = useCallback(async (address) => {
    try {
      const authData = await checkAuthorization(address);
      setIsAuthorized(authData.isAuthorized);
      setOwner(authData.owner);
    } catch (err) {
      console.error('Authorization check error:', err);
      showAlert('error', 'Authorization check failed', 'Could not verify your issuer status.');
    }
  }, [showAlert]);

  const checkUserBalance = useCallback(async (address) => {
    try {
      const eth = await getBalance(address);
      setBalance(eth);
      if (parseFloat(eth) < 0.001) {
        showAlert('warning', 'Low balance',
          `Your wallet has ${parseFloat(eth).toFixed(6)} Sepolia ETH. Get free test ETH from a faucet.`);
      }
    } catch (err) {
      console.error('Balance check error:', err);
      setBalance('0');
    }
  }, [showAlert]);

  useEffect(() => {
    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        setUserAddress(null);
        setIsAuthorized(false);
        showAlert('error', 'Wallet disconnected', 'Please connect your wallet to continue.');
      } else {
        setUserAddress(accounts[0]);
        checkUserAuthorization(accounts[0]);
        checkUserBalance(accounts[0]);
      }
    };

    const init = async () => {
      setCheckingAuth(true);
      if (!window.ethereum) {
        setCheckingAuth(false);
        return;
      }
      try {
        const address = await getCurrentAccount();
        if (address) {
          setUserAddress(address);
          await checkUserAuthorization(address);
          await checkUserBalance(address);
        }
      } catch (err) {
        console.error('Wallet check error:', err);
        showAlert('error', 'Connection error', 'Error checking wallet connection.');
      } finally {
        setCheckingAuth(false);
      }
    };

    init();
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', () => window.location.reload());
    }
    return () => {
      if (window.ethereum) window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
    };
  }, [checkUserAuthorization, checkUserBalance, showAlert]);

  const handleConnectWallet = async () => {
    try {
      const address = await connectWallet();
      setUserAddress(address);
      await checkUserAuthorization(address);
      await checkUserBalance(address);
    } catch (err) {
      showAlert('warning', 'Connection failed',
        err.code === 4001 ? 'You rejected the connection request.' : 'Failed to connect wallet.');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setFormData((prev) => ({ ...prev, file: e.target.files[0] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;

    if (!userAddress) {
      showAlert('error', 'Wallet not connected', 'Please connect your wallet first.');
      return;
    }
    if (!isAuthorized) {
      showAlert('error', 'Not authorized', 'Ask the contract owner to authorize your wallet.');
      return;
    }
    if (parseFloat(balance) < LOW_BALANCE) {
      const proceed = window.confirm(
        `Your balance is very low (${parseFloat(balance).toFixed(6)} ETH). The transaction may fail. Continue?`
      );
      if (!proceed) return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      showAlert('info', 'Step 1 of 2', 'Uploading the file to IPFS...');
      const uploadResult = await uploadCertificate(formData.file, formData.studentName);

      showAlert('info', 'Step 2 of 2', 'Recording the certificate on the blockchain. This can take a moment...');
      const issueResult = await issueCertificate(formData.studentName, formData.course, uploadResult.ipfsHash);

      setResult({ ...issueResult, ipfsUrl: uploadResult.url });
      showAlert('success', 'Certificate issued', 'It is now recorded on the blockchain.');

      setFormData({ studentName: '', course: '', file: null });
      form.reset();
      await checkUserBalance(userAddress);
    } catch (err) {
      console.error('Issue certificate error:', err);
      const msg = err.response?.data?.error || err.message || 'Failed to issue certificate';
      if (err.code === 4001) {
        showAlert('warning', 'Transaction rejected', 'You rejected the transaction.');
      } else if (msg.includes('insufficient funds')) {
        showAlert('error', 'Insufficient funds', 'Not enough Sepolia ETH. Get some from a faucet such as sepoliafaucet.com.');
      } else if (msg.includes('Not an authorized issuer')) {
        showAlert('error', 'Not authorized', 'This wallet is not allowed to issue certificates.');
      } else {
        showAlert('error', 'Error', msg);
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return <div className="center">Checking wallet and authorization...</div>;
  }

  const lowBalance = parseFloat(balance) < LOW_BALANCE;

  return (
    <section>
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <div>
              <strong>{t.title}</strong>
              <span>{t.message}</span>
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss">×</button>
          </div>
        ))}
      </div>

      <h2>Issue a certificate</h2>
      <p className="lead">The file is stored on IPFS and its details are recorded on the blockchain.</p>

      {!userAddress && (
        <div className="notice notice-warn">
          <h3>Connect your wallet</h3>
          {window.ethereum ? (
            <>
              <p>Connect MetaMask so we can check that you are an authorized issuer.</p>
              <div className="actions" style={{ marginTop: 12 }}>
                <button onClick={handleConnectWallet} className="btn">Connect MetaMask</button>
              </div>
            </>
          ) : (
            <>
              <p>MetaMask was not detected in this browser.</p>
              <div className="actions" style={{ marginTop: 12 }}>
                <a className="btn" href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">
                  Install MetaMask
                </a>
              </div>
            </>
          )}
        </div>
      )}

      {userAddress && (
        <>
          <AuthorizationBanner isAuthorized={isAuthorized} owner={owner} userAddress={userAddress} />
          <div className="status-bar">
            <span>Wallet balance: <strong>{parseFloat(balance).toFixed(6)} Sepolia ETH</strong></span>
            <span className={lowBalance ? 'status-low' : 'status-ok'}>
              {lowBalance ? 'Balance too low' : 'Balance OK'}
            </span>
          </div>
        </>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="studentName">Student name</label>
            <input type="text" id="studentName" name="studentName" value={formData.studentName}
              onChange={handleInputChange} required placeholder="e.g. Asha Verma" disabled={!isAuthorized} />
          </div>

          <div className="field">
            <label htmlFor="course">Course name</label>
            <input type="text" id="course" name="course" value={formData.course}
              onChange={handleInputChange} required placeholder="e.g. Blockchain Development" disabled={!isAuthorized} />
          </div>

          <div className="field">
            <label htmlFor="certificate">Certificate file</label>
            <input type="file" id="certificate" onChange={handleFileChange}
              accept=".pdf,.jpg,.jpeg,.png" required disabled={!isAuthorized} />
            <p className="hint">PDF, JPG or PNG, up to 10 MB.</p>
          </div>

          <button type="submit" className="btn btn-block" disabled={loading || !isAuthorized}>
            {loading ? (<><span className="spinner"></span>Processing...</>)
              : !isAuthorized ? 'Not authorized' : 'Issue certificate'}
          </button>
        </form>

        {error && <p className="error-text">{error}</p>}

        {result && (
          <div className="result issued">
            <div className="result-head">Certificate issued</div>
            <dl className="rows">
              <div className="row">
                <dt>Certificate ID</dt>
                <dd><code>{result.certId}</code></dd>
              </div>
              <div className="row">
                <dt>Transaction</dt>
                <dd>
                  <a href={`https://sepolia.etherscan.io/tx/${result.transactionHash}`} target="_blank" rel="noopener noreferrer">
                    View on Etherscan
                  </a>
                </dd>
              </div>
              <div className="row">
                <dt>File</dt>
                <dd>
                  <a href={result.ipfsUrl} target="_blank" rel="noopener noreferrer">View on IPFS</a>
                </dd>
              </div>
            </dl>
            <div style={{ padding: '0 16px 16px' }}>
              <button className="btn btn-ghost btn-small" onClick={() => {
                navigator.clipboard.writeText(result.certId);
                showAlert('success', 'Copied', 'Certificate ID copied to clipboard.');
              }}>
                Copy certificate ID
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default IssueCertificate;

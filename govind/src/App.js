import React, { useState, useEffect } from 'react';
import './App.css';

const SERVICE_UUID = "12345678-1234-1234-1234-123456789abc";
const CHARACTERISTIC_UUID = "abcd1234-ab12-ab12-ab12-abcdef123456";
const BASE_URL = `http://${window.location.hostname}:8000/api`;

function App() {
  const [braceletOn, setBraceletOn] = useState(false);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState('Not connected');
  const [sosLog, setSosLog] = useState([]);
  const [characteristic, setCharacteristic] = useState(null);
  const [activeStart, setActiveStart] = useState('21:00');
  const [activeEnd, setActiveEnd] = useState('06:00');
  const [screen, setScreen] = useState('home');
  const [contacts, setContacts] = useState([]);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRelation, setNewRelation] = useState('');
  const [phoneMode, setPhoneMode] = useState('victim');
  const [isActiveHour, setIsActiveHour] = useState(false);

  useEffect(() => {
    fetchContacts();
    fetchActiveHours();
    fetchSOSLog();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      checkActiveHours();
      if (phoneMode === 'family') {
        checkForSOS();
      }
    }, 10000);
    checkActiveHours();
    return () => clearInterval(interval);
  }, [characteristic, activeStart, activeEnd, phoneMode]);

  const fetchContacts = async () => {
    try {
      const res = await fetch(`${BASE_URL}/contacts/`);
      const data = await res.json();
      setContacts(data);
    } catch (err) {
      console.log('Fetch contacts error:', err);
    }
  };

  const fetchActiveHours = async () => {
    try {
      const res = await fetch(`${BASE_URL}/active-hours/`);
      const data = await res.json();
      if (data.start_time) setActiveStart(data.start_time.slice(0, 5));
      if (data.end_time) setActiveEnd(data.end_time.slice(0, 5));
    } catch (err) {
      console.log('Fetch hours error:', err);
    }
  };

  const fetchSOSLog = async () => {
    try {
      const res = await fetch(`${BASE_URL}/sos/alerts/`);
      const data = await res.json();
      setSosLog(data);
    } catch (err) {
      console.log('Fetch SOS error:', err);
    }
  };

  const checkForSOS = async () => {
    try {
      const res = await fetch(`${BASE_URL}/sos/receive/`);
      const data = await res.json();
      if (data.sos_active) {
        setScreen('sos_alert');
        setStatus('🚨 SOS RECEIVED!');
        vibratePhone();
        fetchSOSLog();
      }
    } catch (err) {
      console.log('Check SOS error:', err);
    }
  };

  const vibratePhone = () => {
    if (navigator.vibrate) {
      navigator.vibrate([300, 100, 300, 100, 500, 100, 300, 100, 300]);
    }
  };

  const checkActiveHours = () => {
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    const [sh, sm] = activeStart.split(':').map(Number);
    const [eh, em] = activeEnd.split(':').map(Number);
    const start = sh * 60 + sm;
    const end = eh * 60 + em;
    let active = false;
    if (start > end) {
      active = current >= start || current <= end;
    } else {
      active = current >= start && current <= end;
    }
    setIsActiveHour(active);
    if (characteristic) {
      sendCommand(active ? 'ACTIVE' : 'INACTIVE');
    }
    setStatus(active ? '🌙 Active hours — 2 taps = SOS' : '☀️ Inactive hours — 3 taps = SOS');
  };

  const connectBracelet = async () => {
    try {
      setStatus('Scanning...');
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ name: 'SOS_Bracelet' }],
        optionalServices: [SERVICE_UUID]
      });
      setStatus('Connecting...');
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(SERVICE_UUID);
      const char = await service.getCharacteristic(CHARACTERISTIC_UUID);
      await char.startNotifications();
      char.addEventListener('characteristicvaluechanged', (e) => {
        const value = new TextDecoder().decode(e.target.value);
        handleBraceletMessage(value);
      });
      setCharacteristic(char);
      setConnected(true);
      setStatus('✅ Bracelet Connected!');
      device.addEventListener('gattserverdisconnected', () => {
        setConnected(false);
        setCharacteristic(null);
        setStatus('Disconnected! Reconnect.');
      });
      checkActiveHours();
    } catch (err) {
      setStatus('Connection failed: ' + err.message);
    }
  };

  const sendCommand = async (cmd) => {
    if (!characteristic) return;
    try {
      const encoder = new TextEncoder();
      await characteristic.writeValue(encoder.encode(cmd));
    } catch (err) {
      console.log('Send error:', err);
    }
  };

  const handleBraceletMessage = (value) => {
    if (value === 'BRACELET_ON') {
      setBraceletOn(true);
      setStatus('🟢 Bracelet turned ON');
    }
    if (value === 'BRACELET_OFF') {
      setBraceletOn(false);
      setStatus('🔴 Bracelet turned OFF');
    }
    if (value === 'SOS_ACTIVE' || value === 'SOS_INACTIVE') {
      setStatus('🚨 SOS TRIGGERED!');
      vibratePhone();
      triggerSOS(value);
    }
  };

  const sendSOSToServer = async (lat, lng, type) => {
    try {
      const res = await fetch(`${BASE_URL}/sos/trigger/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: lat,
          longitude: lng,
          alert_type: type
        })
      });
      const data = await res.json();
      if (data.success) {
        setStatus('🚨 SOS SENT!');
        setScreen('sos_alert');
        fetchSOSLog();
      }
    } catch (err) {
      console.log('SOS trigger error:', err);
    }
  };

  const triggerSOS = (type) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          // GPS success
          sendSOSToServer(pos.coords.latitude, pos.coords.longitude, type);
        },
        (error) => {
          // GPS failed — send SOS anyway with 0,0
          console.log('GPS error:', error);
          sendSOSToServer(0.0, 0.0, type);
        },
        { timeout: 5000 }
      );
    } else {
      // No geolocation support — send SOS anyway
      sendSOSToServer(0.0, 0.0, type);
    }
  };

  const saveActiveHours = async () => {
    try {
      await fetch(`${BASE_URL}/active-hours/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_time: activeStart,
          end_time: activeEnd
        })
      });
      setStatus('✅ Active hours saved!');
      checkActiveHours();
    } catch (err) {
      console.log('Save hours error:', err);
    }
  };

  const addContact = async () => {
    if (!newName || !newPhone) return;
    try {
      await fetch(`${BASE_URL}/contacts/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          phone: newPhone,
          relation: newRelation
        })
      });
      setNewName('');
      setNewPhone('');
      setNewRelation('');
      fetchContacts();
    } catch (err) {
      console.log('Add contact error:', err);
    }
  };

  const deleteContact = async (id) => {
    try {
      await fetch(`${BASE_URL}/contacts/${id}/delete/`, {
        method: 'DELETE'
      });
      fetchContacts();
    } catch (err) {
      console.log('Delete contact error:', err);
    }
  };

  const markAsSafe = async () => {
    if (sosLog.length > 0) {
      try {
        await fetch(`${BASE_URL}/sos/alerts/`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (err) {
        console.log('Resolve error:', err);
      }
    }
    setScreen('home');
    setStatus(isActiveHour
      ? '🌙 Active hours — 2 taps = SOS'
      : '☀️ Inactive hours — 3 taps = SOS');
  };

  return (
    <div className="app">

      <div className="header">
        <img src="/logo.png" alt="Govind"
          style={{width:'60px', height:'60px', borderRadius:'50%', marginBottom:'8px'}}/>
        <h1 style={{ color: "#14B8A6" }}>GOVIND</h1>
        <div className="mode-toggle">
          <button
            className={phoneMode === 'victim' ? 'mode-btn active' : 'mode-btn'}
            onClick={() => setPhoneMode('victim')}>
            👤 My Device
          </button>
          <button
            className={phoneMode === 'family' ? 'mode-btn active' : 'mode-btn'}
            onClick={() => setPhoneMode('family')}>
            👥 Family
          </button>
        </div>
      </div>

      <div className="nav">
        <button className={screen === 'home' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setScreen('home')}>🏠<br/>Home</button>
        <button className={screen === 'settings' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setScreen('settings')}>⚙️<br/>Settings</button>
        <button className={screen === 'contacts' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setScreen('contacts')}>👥<br/>Contacts</button>
        <button className={screen === 'log' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => setScreen('log')}>📋<br/>Log</button>
      </div>

      {screen === 'sos_alert' && (
        <div className="sos-screen">
          <div className="sos-header">
            <div className="sos-icon">🚨</div>
            <h1>SOS ALERT!</h1>
            <p>Emergency alert triggered!</p>
          </div>
          <div className="sos-body">
            {sosLog.length > 0 && (
              <>
                <div className="sos-detail-card">
                  <div className="label">📍 LOCATION</div>
                  {sosLog[0].latitude !== 0 && sosLog[0].longitude !== 0 ? (
                    <>
                      <div className="value">Live GPS captured</div>
                      
                        <a href={`https://maps.google.com/?q=${sosLog[0].latitude},${sosLog[0].longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="maps-btn">
                        📍 Open in Google Maps
                      </a>
                    </>
                  ) : (
                    <div className="value">GPS unavailable — location not captured</div>
                  )}
                </div>
                <div className="sos-detail-card">
                  <div className="label">⏰ TIME</div>
                  <div className="value">
                    {new Date(sosLog[0].timestamp).toLocaleString()}
                  </div>
                </div>
                <div className="sos-detail-card">
                  <div className="label">🔔 TYPE</div>
                  <div className="value">{sosLog[0].alert_type}</div>
                </div>
              </>
            )}
            <button className="connect-btn success" onClick={markAsSafe}>
              ✅ Mark as Safe
            </button>
          </div>
        </div>
      )}

      {screen === 'home' && phoneMode === 'victim' && (
        <div className="screen">
          <div className="card">
            <div className="status-row">
              <div className={`status-dot ${connected ? 'green' : 'red'}`}></div>
              <div className="status-text">{status}</div>
            </div>
          </div>

          <div className="bracelet-card">
            <h2>{braceletOn ? '🟢 Bracelet ON' : '🔴 Bracelet OFF'}</h2>
            <p>{braceletOn ? 'Monitoring active' : 'Tap bracelet once to turn ON'}</p>
            <div className="sos-circle">🚨</div>
            <p className="hint-text">
              {isActiveHour ? '🌙 Active — 2 taps = SOS' : '☀️ Inactive — 3 taps = SOS'}
            </p>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="icon">👥</div>
              <div className="label">Contacts</div>
              <div className="value">{contacts.length}</div>
            </div>
            <div className="stat-card">
              <div className="icon">⏰</div>
              <div className="label">Active from</div>
              <div className="value" style={{fontSize:'13px'}}>
                {activeStart}–{activeEnd}
              </div>
            </div>
          </div>

          {!connected && (
            <button className="connect-btn" onClick={connectBracelet}>
              🔗 Connect Bracelet
            </button>
          )}

          {connected && (
            <div className="connected-box">
              <p>✅ Connected to SOS_Bracelet</p>
              <p>1 tap = ON / OFF</p>
              <p>{isActiveHour ? '🌙 2 taps = SOS' : '☀️ 3 taps = SOS'}</p>
            </div>
          )}
        </div>
      )}

      {screen === 'home' && phoneMode === 'family' && (
        <div className="screen">
          <div className="family-safe">
            <h3>✅ All Safe</h3>
            <p>Checking for SOS every 10 seconds</p>
          </div>
          <div className="card">
            <div className="status-row">
              <div className="status-dot green"></div>
              <div className="status-text">Monitoring active</div>
            </div>
          </div>
        </div>
      )}

      {screen === 'settings' && (
        <div className="settings">
          <h2>⚙️ Settings</h2>
          <div className="setting-group">
            <label>Active Hours Start (danger time)</label>
            <input
              type="time"
              value={activeStart}
              onChange={(e) => setActiveStart(e.target.value)}
            />
          </div>
          <div className="setting-group">
            <label>Active Hours End</label>
            <input
              type="time"
              value={activeEnd}
              onChange={(e) => setActiveEnd(e.target.value)}
            />
          </div>
          <div className="info-box">
            <p>🌙 Active: {activeStart} to {activeEnd}</p>
            <p>During active hours → 2 taps = SOS</p>
            <p>Outside active hours → 3 taps = SOS</p>
          </div>
          <button className="connect-btn" onClick={saveActiveHours}>
            ✅ Save & Apply
          </button>
        </div>
      )}

      {screen === 'contacts' && (
        <div className="contacts-screen">
          <h2>👥 Emergency Contacts</h2>
          <div className="add-contact">
            <input
              placeholder="Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <input
              placeholder="Phone number"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
            <input
              placeholder="Relation (eg. Mom, Police)"
              value={newRelation}
              onChange={(e) => setNewRelation(e.target.value)}
            />
            <button className="connect-btn" onClick={addContact}>
              ➕ Add Contact
            </button>
          </div>
          {contacts.length === 0 && (
            <p className="no-log">No contacts added yet!</p>
          )}
          {contacts.map((c) => (
            <div key={c.id} className="contact-item">
              <div className="contact-avatar">👤</div>
              <div className="contact-info">
                <div className="contact-name">{c.name}</div>
                <div className="contact-phone">{c.phone} • {c.relation}</div>
              </div>
              <button className="delete-btn" onClick={() => deleteContact(c.id)}>🗑️</button>
            </div>
          ))}
        </div>
      )}

      {screen === 'log' && (
        <div className="log-screen">
          <h2>📋 SOS Log</h2>
          {sosLog.length === 0 && (
            <p className="no-log">No SOS alerts yet. Stay safe! 💙</p>
          )}
          {sosLog.map((log, i) => (
            <div key={i} className="log-item">
              <p>🚨 SOS at {new Date(log.timestamp).toLocaleString()}</p>
              <p>📍 {log.latitude !== 0 ? `${log.latitude}, ${log.longitude}` : 'Location unavailable'}</p>
              <p>Type: {log.alert_type}</p>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}

export default App;
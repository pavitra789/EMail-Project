import { useState, useEffect } from 'react';
import { GoogleOAuthProvider, useGoogleLogin } from '@react-oauth/google';
import { Search, Bell, Settings, Inbox, AlertCircle, Menu, LogOut, CheckCircle2, Volume2, SquareSquare, Key, CalendarClock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import toast, { Toaster } from 'react-hot-toast';
import { mockEmails } from './data/mockEmails';

function Dashboard({ clientId, onChangeClientId }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [accessToken, setAccessToken] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [emails, setEmails] = useState(mockEmails); // fallback to mock until fetched
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [activeFilter, setActiveFilter] = useState('inbox');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const googleLogin = useGoogleLogin({
    scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
    onSuccess: async (tokenResponse) => {
      const token = tokenResponse.access_token;
      setAccessToken(token);
      setIsAuthenticated(true);
      toast.success('Successfully authenticated with Google');
      
      try {
        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v1/userinfo?alt=json', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const userInfo = await userInfoRes.json();
        setUserProfile(userInfo);
      } catch (err) {
        console.error(err);
      }
      await fetchRealEmails(token);
    },
    onError: (error) => toast.error('Login Failed: ' + (error.message || JSON.stringify(error)))
  });

  const handleLogin = () => {
    if (clientId === 'DEMO_MODE') {
      setIsAuthenticated(true);
      setUserProfile({
        name: "Pavitra R",
        email: "pavitra@example.com",
        picture: "https://ui-avatars.com/api/?name=Pavitra&background=6366f1&color=fff"
      });
      toast.success('Successfully logged in (Demo Mode)');
    } else {
      googleLogin();
    }
  };

  const setDemoMode = () => {
    // If they click Demo Mode from the dashboard directly
    setIsAuthenticated(true);
    setUserProfile({
      name: "Pavitra R",
      email: "pavitra@example.com",
      picture: "https://ui-avatars.com/api/?name=Pavitra&background=6366f1&color=fff"
    });
    toast.success('Successfully loaded Demo Mode', { icon: '🚀' });
  };

  const fetchRealEmails = async (token) => {
// ... remaining fetch code is same (no changes here, just keeping it intact below)
    setIsLoading(true);
    try {
      const res = await fetch('https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=10', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error.message || "Failed to fetch from Gmail API");
      }

      const data = await res.json();
      
      if (data.messages && data.messages.length > 0) {
        const fullEmails = await Promise.all(data.messages.map(async (msg) => {
          const detailRes = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const detail = await detailRes.json();
          const headers = detail.payload?.headers || [];
          const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value || 'No Subject';
          const sender = headers.find(h => h.name.toLowerCase() === 'from')?.value || 'Unknown Sender';
          const date = headers.find(h => h.name.toLowerCase() === 'date')?.value || new Date().toISOString();
          
          const lowerSnippet = (detail.snippet || '').toLowerCase();
          const isImportant = lowerSnippet.includes('urgent') || lowerSnippet.includes('important') || lowerSnippet.includes('deadline');
          const hasTask = lowerSnippet.includes('do') || lowerSnippet.includes('please') || lowerSnippet.includes('review') || lowerSnippet.includes('sign') || lowerSnippet.includes('meeting');
          
          let tasks = [];
          if (hasTask) {
            tasks.push({
              id: `t_${msg.id}`,
              text: `Auto-extracted detail: "${detail.snippet.substring(0, 50)}..."`,
              deadline: new Date(Date.now() + 86400000).toISOString(),
              completed: false,
              assignee: 'You'
            });
          }

          return {
            id: msg.id, sender: sender, name: sender.split('<')[0].trim().replace(/"/g, ''),
            subject: subject, snippet: detail.snippet, fullBody: detail.snippet,
            date: new Date(date).toISOString(), isImportant: isImportant, tasks: tasks,
            read: !(detail.labelIds || []).includes('UNREAD'), category: "Inbox"
          };
        }));
        
        setEmails(fullEmails);
        toast.success("Loaded live emails from your Gmail!");
      } else {
        toast('No emails found in this account.');
      }
    } catch (err) {
      console.error("Gmail API Error:", err);
      toast.error(`API Error: ${err.message}. (Did you enable Gmail API in Google Cloud?)`, { duration: 6000 });
      setEmails(mockEmails); 
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setAccessToken(null);
    setUserProfile(null);
    setEmails(mockEmails);
    toast.success('Logged out successfully');
  };

  const readEmailAloud = (email) => {
    if (!('speechSynthesis' in window)) {
      toast.error("Your browser doesn't support text to speech.");
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(`Email from ${email.name}. Subject: ${email.subject}. Body: ${email.fullBody || email.snippet}`);
    utterance.volume = 1; utterance.rate = 0.9;
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
    toast.success('Reading email aloud...');
  };

  const markTaskCompleted = (emailId, taskId) => {
    setEmails(prev => prev.map(email => {
      if (email.id === emailId) {
        return {
          ...email,
          tasks: email.tasks.map(t => t.id === taskId ? { ...t, completed: true } : t)
        };
      }
      return email;
    }));
    toast.success("Task marked as completed!");
  };

  const addToCalendar = async (task, emailSubject) => {
    if (!accessToken) {
      toast.error("Not fully authenticated with Calendar permissions. (Demo Mode cannot modify real calendar)");
      return;
    }
    // Set start time 1 hour from now for demonstration
    const startTime = new Date();
    startTime.setHours(startTime.getHours() + 1);
    
    const endTime = new Date(startTime.getTime());
    endTime.setHours(endTime.getHours() + 1);

    const event = {
      summary: `Task: ${task.text.substring(0, 30)}`,
      description: `Auto-generated event from Email: ${emailSubject}\nTask Details: ${task.text}`,
      start: { dateTime: startTime.toISOString() },
      end: { dateTime: endTime.toISOString() },
    };

    try {
      const resp = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(event)
      });
      if (resp.ok) {
        toast.success("Successfully added event to Google Calendar!");
      } else {
        const errorData = await resp.json();
        toast.error(`Calendar HTTP Error: ${errorData.error.message}`);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to add to Google Calendar.");
    }
  };

  const filteredEmails = emails.filter(email => {
    const matchesSearch = email.subject.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          email.sender.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (activeFilter === 'important') return email.isImportant;
    if (activeFilter === 'tasks') return email.tasks.some(t => !t.completed);
    return true; 
  });

  if (!isAuthenticated) {
    return (
      <div className="app-container" style={{ alignItems: 'center', justifyItems: 'center', justifyContent: 'center' }}>
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
          className="glass-panel" style={{ padding: '3rem', width: '100%', maxWidth: '450px', textAlign: 'center' }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
            <div style={{ background: 'var(--accent-gradient)', padding: '1rem', borderRadius: '20px', boxShadow: 'var(--shadow-glow)' }}>
              <Inbox size={48} color="white" />
            </div>
          </div>
          <h1 style={{ marginBottom: '0.5rem', fontSize: '2rem' }}>AeroMail AI</h1>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2.5rem' }}>Smart Email Task Automation System</p>
          
          <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '1rem', marginBottom: '1rem' }} onClick={handleLogin}>
            <svg style={{ width: '20px', height: '20px', marginRight: '8px' }} viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Sign in with Google
          </button>

          <button onClick={setDemoMode} style={{ 
            background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)',
            padding: '1rem', borderRadius: 'var(--radius-full)', fontSize: '0.95rem', width: '100%', marginBottom: '1.5rem', transition: 'all 0.2s', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
          }}>
            <SquareSquare size={18} /> Explore App securely with Demo Data
          </button>
          
          <button className="icon-btn" style={{ margin: '0 auto', width: 'auto', padding: '0.5rem 1rem', borderRadius: '8px' }} onClick={onChangeClientId}>
            <Key size={14} style={{ marginRight: '6px' }} /> Update Client ID Configuration
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ background: 'var(--accent-gradient)', padding: '0.5rem', borderRadius: '12px' }}>
            <Inbox size={24} color="white" />
          </div>
          <h2 style={{ fontSize: '1.25rem', letterSpacing: '-0.5px' }}>AeroMail</h2>
        </div>

        <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem' }}>Folders</p>
          
          <button 
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)',
              background: activeFilter === 'inbox' ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
              color: activeFilter === 'inbox' ? 'var(--accent-primary)' : 'var(--text-secondary)'
            }}
            onClick={() => setActiveFilter('inbox')}
          >
            <Inbox size={20} /> <span style={{ fontWeight: 500 }}>Inbox</span>
            <span className="badge" style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.05)' }}>{emails.length}</span>
          </button>
          
          <button 
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)',
              background: activeFilter === 'important' ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
              color: activeFilter === 'important' ? 'var(--accent-primary)' : 'var(--text-secondary)'
            }}
            onClick={() => setActiveFilter('important')}
          >
            <AlertCircle size={20} /> <span style={{ fontWeight: 500 }}>Important</span>
            <span className="badge badge-danger" style={{ marginLeft: 'auto' }}>
              {emails.filter(e => e.isImportant).length}
            </span>
          </button>

          <button 
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)',
              background: activeFilter === 'tasks' ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
              color: activeFilter === 'tasks' ? 'var(--accent-primary)' : 'var(--text-secondary)'
            }}
            onClick={() => setActiveFilter('tasks')}
          >
            <CheckCircle2 size={20} /> <span style={{ fontWeight: 500 }}>Auto-Tasks</span>
            <span className="badge badge-warning" style={{ marginLeft: 'auto' }}>
              {emails.filter(e => e.tasks.some(t => !t.completed)).length}
            </span>
          </button>
        </div>

        <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <img src={userProfile?.picture || "https://ui-avatars.com/api/?name=User"} alt="Profile" style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{userProfile?.name || 'User'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{userProfile?.email || 'Logged In'}</div>
          </div>
          <button className="icon-btn" onClick={logout} title="Log Out"><LogOut size={18} /></button>
        </div>
      </aside>

      {/* Main Mail List */}
      <main className="main-content">
        <header className="top-bar">
          <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" placeholder="Search emails, tasks, deadlines..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-full)', color: 'white', outline: 'none'
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="icon-btn"><Bell size={20} /></button>
          </div>
        </header>

        <div className="email-list">
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
              <div className="spinner" style={{ border: '4px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent-primary)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }} />
              <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
              <h3>Loading your live emails...</h3>
            </div>
          ) : (
            <AnimatePresence>
              {filteredEmails.map(email => (
                <motion.div
                  key={email.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                  whileHover={{ scale: 1.01 }} className="glass-panel"
                  style={{
                    padding: '1.25rem', cursor: 'pointer',
                    borderLeft: email.isImportant ? '4px solid var(--danger)' : '1px solid var(--border-color)',
                    background: selectedEmail?.id === email.id ? 'var(--bg-panel-hover)' : 'var(--bg-panel)'
                  }}
                  onClick={() => setSelectedEmail(email)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ 
                        width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '14px'
                      }}>
                        {email.name.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600 }}>{email.name}</span>
                      {email.tasks.some(t => !t.completed) && <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>Task Auto-Detected</span>}
                      {email.tasks.every(t => t.completed) && email.tasks.length > 0 && <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>Tasks Completed</span>}
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {formatDistanceToNow(new Date(email.date), { addSuffix: true })}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem', color: email.read ? 'var(--text-secondary)' : 'white' }}>{email.subject}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {email.snippet}
                  </p>
                </motion.div>
              ))}
              {filteredEmails.length === 0 && (
                <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
                  <SquareSquare size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                  <h3>No emails found</h3>
                  <p>Try adjusting your search or filters</p>
                </div>
              )}
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Reading Pane */}
      {selectedEmail && (
        <aside className="email-reading-pane animate-fade-in">
          <div className="top-bar" style={{ justifyContent: 'space-between', padding: '0 1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className={`icon-btn ${isSpeaking ? 'active' : ''}`} onClick={() => readEmailAloud(selectedEmail)} title="Read Aloud (Voice Support)">
                <Volume2 size={20} />
              </button>
            </div>
            <button className="icon-btn" onClick={() => setSelectedEmail(null)}><Menu size={20} /></button>
          </div>
          
          <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem' }}>{selectedEmail.subject}</h2>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
              <div style={{ 
                width: '48px', height: '48px', borderRadius: '50%', background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '20px'
              }}>
                {selectedEmail.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{selectedEmail.name}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{selectedEmail.sender}</div>
              </div>
            </div>

            {selectedEmail.isImportant && (
              <div className="glass" style={{ padding: '1rem', marginBottom: '1.5rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--danger)', fontWeight: 600, marginBottom: '0.5rem' }}>
                  <AlertCircle size={18} /> High Priority
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>AI has marked this email as highly important and requiring immediate attention.</p>
              </div>
            )}

            {selectedEmail.tasks.length > 0 && (
              <div className="glass" style={{ padding: '1rem', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--warning)', fontWeight: 600, marginBottom: '1rem' }}>
                  <CheckCircle2 size={18} /> Contextual Tasks
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedEmail.tasks.map(task => (
                    <div key={task.id} style={{ 
                        background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '8px', 
                        borderLeft: task.completed ? '3px solid var(--success)' : '3px solid var(--warning)',
                        opacity: task.completed ? 0.6 : 1, transition: 'all 0.3s'
                      }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <div>
                          <p style={{ fontWeight: 500, fontSize: '0.9rem', marginBottom: '0.25rem', textDecoration: task.completed ? 'line-through' : 'none' }}>{task.text}</p>
                          {!task.completed && (
                            <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              <span>Est. Due: <strong style={{ color: 'var(--text-primary)' }}>Tomorrow</strong></span>
                            </div>
                          )}
                        </div>
                        {!task.completed ? (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="icon-btn" style={{ background: 'rgba(16, 185, 129, 0.2)', color: 'var(--success)' }} onClick={() => markTaskCompleted(selectedEmail.id, task.id)} title="Mark Completed"><CheckCircle2 size={16} /></button>
                            <button className="icon-btn" style={{ background: 'rgba(99, 102, 241, 0.2)', color: 'var(--accent-primary)' }} onClick={() => addToCalendar(task, selectedEmail.subject)} title="Add to Calendar"><CalendarClock size={16} /></button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: 'bold' }}>✓ Done</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {selectedEmail.fullBody}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

export default function App() {
  const [clientId, setClientId] = useState(localStorage.getItem('google_client_id') || '');
  const [showConfig, setShowConfig] = useState(!clientId);
  const [tempClientId, setTempClientId] = useState(clientId);

  const saveConfig = (e) => {
    e.preventDefault();
    if(tempClientId.trim().length === 0) {
      toast.error('Client ID is required');
      return;
    }
    localStorage.setItem('google_client_id', tempClientId.trim());
    setClientId(tempClientId.trim());
    setShowConfig(false);
    toast.success('Client ID Saved!');
  };

  const bypassWithDemoData = () => {
    toast.success('Bypassing Google API. Loading Demo Mode...', { icon: '🚀' });
    setClientId('DEMO_MODE'); 
  };

  const ConfigScreen = (
    <div className="app-container" style={{ alignItems: 'center', justifyItems: 'center', justifyContent: 'center' }}>
      <Toaster position="bottom-center" />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-panel" style={{ padding: '3rem', width: '100%', maxWidth: '500px' }}
      >
        <h2 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Configure Google API</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '2rem', textAlign: 'center', lineHeight: 1.5 }}>
          To fetch real emails and create calendar events, please provide your Google OAuth 2.0 Client ID. 
          Ensure you add <code>http://localhost:5173</code> to the Authorized JavaScript origins.
        </p>
        <form onSubmit={saveConfig} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 500 }}>Google Client ID</label>
            <input 
              type="text" 
              placeholder="1234567890-abcxyz.apps.googleusercontent.com"
              value={tempClientId}
              onChange={(e) => setTempClientId(e.target.value)}
              style={{
                width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)', color: 'white', outline: 'none'
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
              Save Configuration
            </button>
          </div>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>Having trouble with Google Cloud APIs?</p>
          <button type="button" onClick={bypassWithDemoData} style={{ 
            background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)',
            padding: '0.75rem 1.5rem', borderRadius: 'var(--radius-md)', fontSize: '0.9rem', width: '100%', transition: 'all 0.2s', cursor: 'pointer'
          }}
          onMouseOver={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.1)'}
          onMouseOut={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.05)'}
          >
            Skip & Continue with Local Demo Data
          </button>
        </div>
      </motion.div>
    </div>
  );

  if (showConfig || !clientId) {
    return ConfigScreen;
  }

  // If using demo mode, bypass GoogleOAuthProvider crashes and just render dashboard
  if (clientId === 'DEMO_MODE') {
    return (
      <div className="app-container">
        <Toaster position="bottom-right" />
        <Dashboard clientId={clientId} onChangeClientId={() => setShowConfig(true)} />
      </div>
    );
  }

  // Only wrap the app if we actually have a Client ID, preventing initialize crashes
  return (
    <GoogleOAuthProvider key={clientId} clientId={clientId}>
      <Toaster position="bottom-right" />
      <Dashboard clientId={clientId} onChangeClientId={() => setShowConfig(true)} />
    </GoogleOAuthProvider>
  );
}

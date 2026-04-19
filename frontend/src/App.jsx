import { useState, useEffect, useRef } from 'react';
import Chart from 'react-apexcharts';
import { Activity, BrainCircuit, Clock } from 'lucide-react';
import './App.css';

function App() {
  const [modelType, setModelType] = useState('rl');
  const [interval, setIntervalVal] = useState('1d');
  const [symbol, setSymbol] = useState('BTC-USD');
  const [chartData, setChartData] = useState([]);
  const [signalData, setSignalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('chart');
  const [livePrice, setLivePrice] = useState(null);
  const [priceChange, setPriceChange] = useState(0);
  const [priceChangePercent, setPriceChangePercent] = useState(0);
  const [dayInfo, setDayInfo] = useState(null);
  const prevPriceRef = useRef(null);

  // Fetch chart data + extract live price
  const fetchData = async () => {
    try {
      const response = await fetch(`http://127.0.0.1:8001/data?symbol=${symbol}&interval=${interval}`);
      const result = await response.json();
      if (result.data && result.data.length > 0) {
        const sliced = result.data.slice(-90);
        const formatted = sliced.map(d => ({
          x: new Date(d.Date).getTime(),
          y: [d.Open, d.High, d.Low, d.Close]
        }));
        setChartData([{ data: formatted }]);

        // Get live price from latest candle
        const latest = result.data[result.data.length - 1];
        const prev = result.data[result.data.length - 2];
        const currentPrice = latest.Close;
        const previousClose = prev ? prev.Close : currentPrice;

        // Animate price flicker
        if (prevPriceRef.current && prevPriceRef.current !== currentPrice) {
          // price changed
        }
        prevPriceRef.current = currentPrice;
        setLivePrice(currentPrice);
        setDayInfo({ high: result.day_high, low: result.day_low, open: result.day_open, close: result.day_close });
        setPriceChange(currentPrice - previousClose);
        setPriceChangePercent(((currentPrice - previousClose) / previousClose) * 100);
      } else {
        setChartData([]);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh every 30 seconds for "live" feel
    const timer = setInterval(fetchData, 30000);
    return () => clearInterval(timer);
  }, [interval, symbol]);

  // Fetch prediction
  useEffect(() => {
    const fetchPrediction = async () => {
      setLoading(true);
      try {
        const response = await fetch(`http://127.0.0.1:8001/predict?symbol=${symbol}&model=${modelType}&interval=${interval}`);
        const result = await response.json();
        setSignalData(result);
      } catch (err) {
        console.error("Error fetching prediction:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchPrediction();
  }, [modelType, interval, symbol]);

  const isPositive = priceChange >= 0;

  const chartOptions = {
    chart: {
      type: 'candlestick',
      background: 'transparent',
      toolbar: { show: false },
      zoom: { enabled: true },
    },
    title: {
      text: '',
    },
    xaxis: {
      type: 'datetime',
      labels: { style: { colors: '#8e95a5', fontSize: '12px' } },
      crosshairs: {
        show: true,
        width: 1,
        position: 'back',
        stroke: { color: '#475569', width: 1, dashArray: 4 }
      }
    },
    yaxis: {
      opposite: true,
      tooltip: { enabled: true },
      labels: { style: { colors: '#8e95a5', fontSize: '12px' }, formatter: (value) => `$${Number(value).toLocaleString()}` },
      crosshairs: {
        show: true,
        position: 'back',
        stroke: { color: '#475569', width: 1, dashArray: 4 }
      }
    },
    grid: { 
      borderColor: 'rgba(255,255,255,0.05)',
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } }
    },
    plotOptions: {
      candlestick: {
        colors: {
          upward: '#10b981',
          downward: '#ef4444'
        },
        wick: { useFillColor: true }
      }
    },
    tooltip: {
      enabled: true,
      theme: 'dark',
      custom: function({ seriesIndex, dataPointIndex, w }) {
        const o = w.globals.seriesCandleO[seriesIndex][dataPointIndex];
        const h = w.globals.seriesCandleH[seriesIndex][dataPointIndex];
        const l = w.globals.seriesCandleL[seriesIndex][dataPointIndex];
        const c = w.globals.seriesCandleC[seriesIndex][dataPointIndex];
        const change = c - o;
        const color = change >= 0 ? '#10b981' : '#ef4444';
        return `<div style="background:#1e293b; border:1px solid #334155; padding:12px 16px; border-radius:8px; font-family:Outfit; min-width:180px;">
          <div style="font-size:12px; color:#64748b; margin-bottom:8px; font-weight:500">${symbol === 'GC=F' ? 'XAUUSD' : symbol}</div>
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <span style="color:#94a3b8">Open:</span>
            <span style="color:#fff; font-weight:700; font-family:monospace">$${Number(o).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2})}</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <span style="color:#94a3b8">High:</span>
            <span style="color:#10b981; font-weight:700; font-family:monospace">$${Number(h).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2})}</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <span style="color:#94a3b8">Low:</span>
            <span style="color:#ef4444; font-weight:700; font-family:monospace">$${Number(l).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2})}</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <span style="color:#94a3b8">Close:</span>
            <span style="color:#fff; font-weight:700; font-family:monospace">$${Number(c).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2})}</span>
          </div>
          <div style="border-top:1px solid #334155; padding-top:6px; text-align:right;">
            <span style="color:${color}; font-weight:600; font-size:13px">${change >= 0 ? '▲' : '▼'} ${change >= 0 ? '+' : ''}${change.toFixed(2)}</span>
          </div>
        </div>`;
      }
    },
    annotations: livePrice ? {
      yaxis: [{
        y: livePrice,
        borderColor: isPositive ? '#10b981' : '#ef4444',
        strokeDashArray: 3,
        borderWidth: 1,
        label: {
          borderColor: isPositive ? '#10b981' : '#ef4444',
          offsetX: 0,
          style: {
            color: '#fff',
            background: isPositive ? '#10b981' : '#ef4444',
            fontSize: '11px',
            fontWeight: 700,
            fontFamily: 'monospace',
            padding: { left: 6, right: 6, top: 3, bottom: 3 }
          },
          position: 'right',
          textAnchor: 'end',
          text: ` ${livePrice.toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2})} `
        }
      }]
    } : {},
    theme: { mode: 'dark' }
  };

  return (
    <div className="dashboard-container">
      <header>
        <div className="title-container">
          <h1>Stock & Crypto Forecaster</h1>
          <p>Multi-Agent AI Prediction System ({symbol})</p>
        </div>
        
        <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
          <div style={{background: 'rgba(0,0,0,0.3)', borderRadius: '8px', padding: '4px', display: 'flex'}}>
            {[{id:'BTC-USD', label:'BTC-USD'}, {id:'ETH-USD', label:'ETH-USD'}, {id:'GC=F', label:'XAUUSD'}, {id:'AAPL', label:'AAPL'}, {id:'TSLA', label:'TSLA'}].map(sym => (
              <button 
                key={sym.id}
                style={{
                  background: symbol === sym.id ? 'rgba(56,189,248,0.2)' : 'transparent', 
                  color: symbol === sym.id ? '#38bdf8' : '#8e95a5', 
                  border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem'
                }}
                onClick={() => setSymbol(sym.id)}
              >
                {sym.label}
              </button>
            ))}
          </div>

          <div className="model-selector" style={{margin: 0}}>
            <button 
              className={`model-btn ${modelType === 'rf' ? 'active' : ''}`}
              onClick={() => setModelType('rf')}
            >
              <Activity size={18} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }}/> 
              Random Forest
            </button>
            <button 
              className={`model-btn ${modelType === 'rl' ? 'active' : ''}`}
              onClick={() => setModelType('rl')}
            >
              <BrainCircuit size={18} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }}/>
              RL Agent (PPO)
            </button>
          </div>
        </div>
      </header>
      
      <div style={{display: 'flex', gap: '1rem', marginBottom: '1rem', justifyContent: 'space-between'}}>
         <div style={{display: 'flex', gap: '1rem'}}>
           <button 
             style={{background: activeTab === 'chart' ? '#38bdf8' : 'rgba(0,0,0,0.3)', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold'}}
             onClick={() => setActiveTab('chart')}
           >Live Chart</button>
           <button 
             style={{background: activeTab === 'stats' ? '#38bdf8' : 'rgba(0,0,0,0.3)', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold'}}
             onClick={() => setActiveTab('stats')}
           >Backtest Stats</button>
           <button 
             style={{background: activeTab === 'log' ? '#38bdf8' : 'rgba(0,0,0,0.3)', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold'}}
             onClick={() => setActiveTab('log')}
           >Trade Logic</button>
         </div>

         {/* Interval Selector */}
         <div style={{display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: '8px', overflow: 'hidden', padding: '4px'}}>
           <div style={{display: 'flex', alignItems: 'center', padding: '0 10px', color: '#8e95a5'}}><Clock size={16}/></div>
           {['15m', '30m', '1h', '1d'].map(tp => (
             <button 
               key={tp}
               style={{
                 background: interval === tp ? 'rgba(56,189,248,0.2)' : 'transparent', 
                 color: interval === tp ? '#38bdf8' : '#8e95a5', 
                 border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem'
               }}
               onClick={() => setIntervalVal(tp)}
             >{tp.toUpperCase()}</button>
           ))}
         </div>
      </div>

      <div className="main-grid">
        {/* LEFT PANEL */}
        <div className="glass-panel chart-panel">
          {activeTab === 'chart' ? (
             <>
               {/* LIVE PRICE TICKER */}
               <div style={{display: 'flex', alignItems: 'baseline', gap: '1rem', marginBottom: '0.5rem', flexWrap: 'wrap'}}>
                 <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                   <span style={{fontSize: '0.85rem', color: '#8e95a5', fontWeight: 500}}>
                     {symbol === 'GC=F' ? 'XAUUSD' : symbol}
                   </span>
                   <span style={{
                     display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%',
                     background: '#10b981', boxShadow: '0 0 6px #10b981',
                     animation: 'pulse 1.5s infinite'
                   }}></span>
                   <span style={{fontSize: '0.75rem', color: '#10b981', fontWeight: 500}}>LIVE</span>
                 </div>
                 {livePrice !== null && (
                   <>
                     <span style={{
                       fontSize: '2.2rem', fontWeight: 700, fontFamily: 'monospace',
                       color: '#f0f0f5', letterSpacing: '-1px'
                     }}>
                       ${livePrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                     </span>
                     <span style={{
                       fontSize: '1rem', fontWeight: 600,
                       color: isPositive ? '#10b981' : '#ef4444',
                       background: isPositive ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                       padding: '4px 10px', borderRadius: '6px'
                     }}>
                       {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}{priceChange.toFixed(2)} ({isPositive ? '+' : ''}{priceChangePercent.toFixed(2)}%)
                     </span>
                   </>
                 )}
               </div>

               <div style={{ flexGrow: 1, width: '100%', minHeight: 0 }}>
                 {chartData.length > 0 ? (
                   <Chart options={chartOptions} series={chartData} type="candlestick" height="100%" />
                 ) : (
                   <div className="center-flex"><div className="loader"></div></div>
                 )}
               </div>

               {/* DAY HIGH / LOW BAR */}
               {dayInfo && (
                 <div style={{display: 'flex', gap: '1.5rem', padding: '10px 14px', background: 'rgba(0,0,0,0.25)', borderRadius: '10px', marginTop: '8px', alignItems: 'center', flexWrap: 'wrap'}}>
                   <div style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                     <span style={{color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px'}}>Open</span>
                     <span style={{color: '#e2e8f0', fontFamily: 'monospace', fontWeight: 600, fontSize: '0.95rem'}}>${dayInfo.open.toLocaleString()}</span>
                   </div>
                   <div style={{width: '1px', height: '20px', background: 'rgba(255,255,255,0.1)'}}></div>
                   <div style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                     <span style={{color: '#10b981', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px'}}>High</span>
                     <span style={{color: '#10b981', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.95rem'}}>${dayInfo.high.toLocaleString()}</span>
                   </div>
                   <div style={{width: '1px', height: '20px', background: 'rgba(255,255,255,0.1)'}}></div>
                   <div style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                     <span style={{color: '#ef4444', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px'}}>Low</span>
                     <span style={{color: '#ef4444', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.95rem'}}>${dayInfo.low.toLocaleString()}</span>
                   </div>
                   <div style={{width: '1px', height: '20px', background: 'rgba(255,255,255,0.1)'}}></div>
                   <div style={{flex: 1, display: 'flex', alignItems: 'center', gap: '8px', minWidth: '150px'}}>
                     <span style={{color: '#ef4444', fontSize: '0.7rem', fontFamily: 'monospace'}}>{dayInfo.low.toLocaleString()}</span>
                     <div style={{flex: 1, height: '6px', background: 'linear-gradient(90deg, #ef4444, #f59e0b, #10b981)', borderRadius: '3px', position: 'relative'}}>
                       <div style={{position: 'absolute', top: '-3px', left: `${Math.min(100, Math.max(0, ((dayInfo.close - dayInfo.low) / Math.max(1, dayInfo.high - dayInfo.low)) * 100))}%`, width: '12px', height: '12px', background: '#fff', borderRadius: '50%', transform: 'translateX(-50%)', boxShadow: '0 0 6px rgba(255,255,255,0.5)'}}></div>
                     </div>
                     <span style={{color: '#10b981', fontSize: '0.7rem', fontFamily: 'monospace'}}>{dayInfo.high.toLocaleString()}</span>
                   </div>
                 </div>
               )}
             </>
          ) : activeTab === 'stats' ? (
            <div style={{ color: '#fff', padding: '1rem' }}>
              <h2>Model Historical Performance (Recent Window)</h2>
              {signalData && signalData.stats ? (
                 <div style={{marginTop: '2rem'}}>
                   <div style={{background: 'rgba(0,0,0,0.2)', padding:'1rem', borderRadius: '12px', marginBottom: '1rem'}}>
                      <p style={{color: '#8e95a5', textTransform: 'uppercase'}}>Total Trades Taken</p>
                      <h3 style={{fontSize: '2rem'}}>{signalData.stats.total_trades}</h3>
                   </div>
                   <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem'}}>
                      <div className="metric-card">
                         <div className="metric-label">Winning Trades (TP Hit)</div>
                         <div className="metric-value tp">{signalData.stats.tp_hits}</div>
                      </div>
                      <div className="metric-card">
                         <div className="metric-label">Losing Trades (SL Hit)</div>
                         <div className="metric-value sl">{signalData.stats.sl_hits}</div>
                      </div>
                      <div className="metric-card">
                         <div className="metric-label">Win Rate</div>
                         <div className="metric-value" style={{color: '#38bdf8'}}>{signalData.stats.win_rate}%</div>
                      </div>
                   </div>
                 </div>
              ) : (
                 <div className="center-flex"><div className="loader"></div></div>
              )}
            </div>
          ) : activeTab === 'log' ? (
            <div style={{ color: '#fff', padding: '1rem', overflowY: 'auto', height: '100%' }}>
              <h2 style={{fontSize: '1.25rem', marginBottom: '1rem'}}>Trade Decision Log (Recent Trades)</h2>
              {signalData && signalData.trade_log && signalData.trade_log.length > 0 ? (
                <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
                  {signalData.trade_log.map((log, idx) => (
                    <div key={idx} style={{background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', padding: '1rem'}}>
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem'}}>
                        <span style={{fontSize: '1rem', fontWeight: 600, color: '#e2e8f0'}}>Trade #{log.trade_num}</span>
                        <span style={{padding: '4px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, background: log.signal === 'BUY' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)', color: log.signal === 'BUY' ? '#10b981' : '#ef4444', border: `1px solid ${log.signal === 'BUY' ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`}}>{log.signal} @ ${log.entry.toLocaleString()}</span>
                      </div>
                      <div style={{marginBottom: '0.5rem'}}>
                        <p style={{color: '#38bdf8', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px'}}>Why this trade?</p>
                        {log.reasons.map((r, i) => (
                          <p key={i} style={{color: '#94a3b8', fontSize: '0.9rem', paddingLeft: '8px', borderLeft: '2px solid rgba(56,189,248,0.3)', marginBottom: '4px'}}>→ {r}</p>
                        ))}
                      </div>
                      {log.improvements.length > 0 && (
                        <div>
                          <p style={{color: '#818cf8', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px'}}>What improved?</p>
                          {log.improvements.map((imp, i) => (
                            <p key={i} style={{color: '#94a3b8', fontSize: '0.9rem', paddingLeft: '8px', borderLeft: '2px solid rgba(129,140,248,0.3)', marginBottom: '4px'}}>✦ {imp}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="center-flex"><div className="loader"></div></div>
              )}
            </div>
          ) : null}
        </div>

        {/* SIGNAL PANEL */}
        <div className="glass-panel signal-panel">
          {loading || !signalData ? (
             <div className="center-flex">
               <div className="loader"></div>
             </div>
          ) : (
            <>
              <div className="signal-header">
                <h2>{signalData.model}</h2>
                <p style={{color: '#8e95a5', marginBottom: '1rem', fontSize: '0.9rem'}}>Current Active Trade</p>
                <div className={`signal-badge ${signalData.signal.toLowerCase()}`}>
                  {signalData.signal}
                </div>
              </div>

              <div className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-label">Entry Price</div>
                  <div className="metric-value entry">${signalData.entry.toLocaleString()}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-label">Risk/Reward</div>
                  <div className="metric-value rr">1 : {signalData.risk_reward}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-label">Stop Loss</div>
                  <div className="metric-value sl">${signalData.stop_loss.toLocaleString()}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-label">Take Profit</div>
                  <div className="metric-value tp">${signalData.take_profit.toLocaleString()}</div>
                </div>
              </div>

              <div className="confidence-bar-container">
                <div className="confidence-label">
                  <span>Model Confidence</span>
                  <span>{signalData.confidence}%</span>
                </div>
                <div className="confidence-bg">
                  <div 
                    className="confidence-fill" 
                    style={{ width: `${signalData.confidence}%`,
                             background: signalData.signal === 'BUY' 
                               ? 'linear-gradient(90deg, #10b981, #059669)' 
                               : 'linear-gradient(90deg, #ef4444, #b91c1c)'
                          }}
                  ></div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;

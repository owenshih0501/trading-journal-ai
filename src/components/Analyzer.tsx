import React, { useState, useCallback } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  Loader2, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  Save,
  Calculator,
  Info
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { cn, type AnalysisResult, type Trade } from '../types';

interface AnalyzerProps {
  onSave: (trade: Partial<Trade>) => void;
}

export default function Analyzer({ onSave }: AnalyzerProps) {
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Manual inputs for calculation (using strings to allow empty input while typing)
  const [accountSize, setAccountSize] = useState<string>("10000");
  const [riskPercent, setRiskPercent] = useState<string>("1");
  const [positionSize, setPositionSize] = useState<string>("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        analyzeImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const compressImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1024;
        const MAX_HEIGHT = 1024;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Apply filters to improve OCR
          ctx.filter = 'contrast(1.2) brightness(1.1)';
          ctx.drawImage(img, 0, 0, width, height);
          
          // Reset filter for any subsequent operations
          ctx.filter = 'none';
          
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        } else {
          resolve(base64Str);
        }
      };
      img.onerror = () => resolve(base64Str);
    });
  };

  const analyzeImage = async (originalBase64: string) => {
    console.log("DEBUG: Starting analysis process...");
    setIsAnalyzing(true);
    setError(null);
    setResult(null);

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("TIMEOUT")), 30000)
    );

    try {
      const compressedBase64 = await compressImage(originalBase64);
      console.log("DEBUG: Image pre-processed (resized and contrast enhanced)");

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.error("DEBUG: API Key is missing!");
        throw new Error("API_KEY_MISSING");
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = "gemini-3-flash-preview";

      const prompt = `
        You are a world-class Trading Data Extraction Expert. Your task is to analyze the provided screenshot with extreme precision.
        
        ### STEP 1: IMAGE CLASSIFICATION
        Identify if the image is:
        1. "Chart": A TradingView, MetaTrader, or CTrader chart showing price action (candlesticks/bars), indicators, and often a Risk/Reward drawing tool (green/red boxes).
        2. "Detail": A text-based trade summary, history list, or position detail card from MT4, MT5, or a mobile broker app.
        
        ### STEP 2: EXPERT EXTRACTION RULES
        
        #### IF TYPE IS "Detail" (MT4/MT5/Mobile App):
        - **OCR PRIORITY**: This is a pure data extraction task. Ignore the background.
        - **SYMBOL**: Look for uppercase strings like "EURUSD", "XAUUSD", "GOLD", "US30", "BTCUSD".
        - **DIRECTION**: Identify "Buy" or "Sell". Often color-coded (Blue/Green for Buy, Red for Sell).
        - **LOT SIZE**: Look for a decimal number near the direction (e.g., "0.10", "1.00", "0.01").
        - **PRICES**: 
            - Entry Price: The price the trade was opened at.
            - Exit Price: The price the trade was closed at. Often shown as "1.1000 -> 1.1050".
        - **TIMESTAMPS**: Extract "Open Time" and "Close Time". Format: "YYYY.MM.DD HH:MM:SS".
        - **FINANCIALS**:
            - Gross Profit: The large number showing profit/loss.
            - Fee/Commission: Look for "Commission" or "Fee".
            - Swap: Look for "Swap".
            - Net Profit: Calculate if possible, or extract the final total.
        - **METRICS**: Extract "Pips", "Delta", or "Percent Change" if visible.
        
        #### IF TYPE IS "Chart" (TradingView/Analysis):
        - **VISUAL ANALYSIS**: Look for the Risk/Reward tool (the green and red overlapping boxes).
        - **ENTRY/SL/TP**: 
            - The line between the green and red boxes is the **Entry**.
            - The end of the green box is the **Take Profit**.
            - The end of the red box is the **Stop Loss**.
        - **DIRECTION**: Green box on top = Long/Buy. Red box on top = Short/Sell.
        - **RR RATIO**: Look for a number like "3.12" or "1:3" inside the tool.
        - **STATUS**: 
            - If price is currently in the green/red area = "Open".
            - If price has hit the TP level = "Take Profit Hit".
            - If price has hit the SL level = "Stopped Out".

        ### OUTPUT REQUIREMENTS
        - Return ONLY a valid JSON object.
        - Be extremely conservative with numbers; if a digit is blurry, use null.
        - Use the "reasoning" field to explain why you classified the image as you did.
        - Use "analysisNotes" to mention any ambiguities (e.g., "Price was slightly blurry, estimated based on context").

        JSON Schema:
        {
          "type": "Chart" | "Detail",
          "symbol": string | null,
          "timeframe": string | null,
          "direction": "Long" | "Short" | "Buy" | "Sell" | null,
          "entryPrice": number | null,
          "stopLoss": number | null,
          "takeProfit": number | null,
          "currentPrice": number | null,
          "exitPrice": number | null,
          "rrRatio": number | null,
          "status": string | null,
          "confidence": number,
          "lotSize": number | null,
          "openTime": string | null,
          "closeTime": string | null,
          "grossProfit": number | null,
          "fee": number | null,
          "swap": number | null,
          "netProfit": number | null,
          "pips": number | null,
          "percentChange": number | null,
          "rawOcrText": string | null,
          "reasoning": string | null,
          "analysisNotes": string | null
        }
      `;

      console.log("DEBUG: Sending request to Gemini API (30s timeout)...");
      
      const imagePart = {
        inlineData: {
          mimeType: "image/jpeg",
          data: compressedBase64.split(',')[1],
        },
      };

      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents: [{ parts: [{ text: prompt }, imagePart] }],
          config: {
            responseMimeType: "application/json",
          }
        }),
        timeoutPromise
      ]) as any;

      console.log("DEBUG: AI Response received successfully");

      const text = response.text;
      if (text) {
        try {
          const parsed = JSON.parse(text) as AnalysisResult;
          console.log("DEBUG: Detected Image Type:", parsed.type);
          console.log("DEBUG: OCR Extracted Text Sample:", parsed.rawOcrText?.substring(0, 100) + "...");
          console.log("DEBUG: Parsed Fields:", parsed);
          setResult(parsed);
        } catch (parseErr) {
          console.error("DEBUG: JSON Parse Error:", parseErr);
          console.log("DEBUG: Raw Text that failed to parse:", text);
          throw new Error("PARSE_ERROR");
        }
      } else {
        throw new Error("EMPTY_RESPONSE");
      }
    } catch (err: any) {
      console.error("DEBUG: Analysis Process Failed:", err);
      
      let errorMessage = "AI Analysis failed.";
      let fallbackReason = "Unknown error";

      if (err.message === "TIMEOUT") {
        errorMessage = "Analysis timed out (30s). The image might be too large or complex.";
        fallbackReason = "API Timeout";
      } else if (err.message === "API_KEY_MISSING") {
        errorMessage = "Gemini API Key is not configured.";
        fallbackReason = "Missing API Key";
      } else if (err.message === "PARSE_ERROR") {
        errorMessage = "Failed to parse the AI's response.";
        fallbackReason = "JSON Parsing Failure";
      } else if (err.message === "EMPTY_RESPONSE") {
        errorMessage = "The AI returned an empty response.";
        fallbackReason = "Empty AI Response";
      }

      setError(`${errorMessage} Using mock data for demonstration.`);
      console.log(`DEBUG: Fallback triggered. Reason: ${fallbackReason}`);

      // Fallback to Mock Data
      const mockResult: AnalysisResult = {
        type: 'Chart',
        symbol: "BTCUSDT",
        timeframe: "1H",
        direction: "Long",
        entryPrice: 65000,
        stopLoss: 64000,
        takeProfit: 68000,
        currentPrice: 65500,
        rrRatio: 3.0,
        status: "Open",
        confidence: 0.85
      };
      setResult(mockResult);
    } finally {
      setIsAnalyzing(false);
      console.log("DEBUG: Analysis process finished");
    }
  };

  const calculatedStats = result ? {
    riskAmount: Number(accountSize) * (Number(riskPercent) / 100),
    rewardAmount: (Number(accountSize) * (Number(riskPercent) / 100)) * result.rrRatio,
    riskPerAccount: Number(riskPercent)
  } : null;

  const handleSaveToJournal = () => {
    if (!result) return;

    const normalizedDate = result.closeTime 
      ? result.closeTime.split(' ')[0].replace(/\./g, '-') 
      : new Date().toISOString().split('T')[0];

    const trade: Partial<Trade> = {
      date: normalizedDate,
      symbol: result.symbol,
      direction: (result.direction === 'Long' || result.direction === 'Buy') ? 'Buy' : 'Sell',
      entryPrice: result.entryPrice,
      exitPrice: result.exitPrice || result.currentPrice || 0,
      stopLoss: result.stopLoss || 0,
      takeProfit: result.takeProfit || 0,
      positionSize: result.lotSize || Number(positionSize) || 0,
      rValue: result.rrRatio || 0,
      strategy: result.type === 'Chart' ? 'Chart Analysis' : 'Trade Detail',
      notes: `AI Analysis (${result.type}). Confidence: ${Math.round(result.confidence * 100)}%. ${result.status ? `Status: ${result.status}` : ''}`,
      followedPlan: true,
      fee: result.fee,
      swap: result.swap,
      openTime: result.openTime,
      closeTime: result.closeTime,
      sourceType: result.type,
      pnl: result.netProfit || result.grossProfit || 0,
    };

    onSave(trade);
    alert("Trade saved to journal!");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Upload Section */}
      <section className="glass rounded-3xl p-8 text-center">
        <div className="max-w-md mx-auto">
          {!image ? (
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl p-12 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all group">
              <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Upload className="text-zinc-500" />
              </div>
              <h3 className="text-lg font-bold mb-2">Upload Screenshot</h3>
              <p className="text-sm text-zinc-500 mb-6">TradingView Chart or MT4/MT5 Detail Card</p>
              <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
              <span className="px-6 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-sm font-bold">Select File</span>
            </label>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                <img src={image} alt="Trade Screenshot" className="w-full h-auto" />
                {isAnalyzing && (
                  <div className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                    <Loader2 className="animate-spin mb-4" size={32} />
                    <p className="font-medium">AI is identifying image type and extracting data...</p>
                  </div>
                )}
              </div>
              <button 
                onClick={() => setImage(null)}
                className="text-xs font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
              >
                Upload a different image
              </button>
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="p-4 bg-danger/10 text-danger rounded-2xl flex items-center gap-3">
          <AlertTriangle size={20} />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {result && (
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Analysis Results */}
          <div className="space-y-6">
            <div className="glass p-8 rounded-3xl">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-bold">AI Analysis Result</h3>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">
                    Detected Type: {result.type === 'Chart' ? 'TradingView Chart' : 'MT4/MT5 Trade Detail'}
                  </p>
                </div>
                {result.status && (
                  <div className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    result.status === 'Open' ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                    result.status === 'Stopped Out' ? "bg-danger/10 text-danger" : "bg-success/10 text-success"
                  )}>
                    {result.status}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-y-6 gap-x-8">
                <ResultItem label="Symbol" value={result.symbol || 'Not detected'} />
                <ResultItem 
                  label="Direction" 
                  value={result.direction || 'Not detected'} 
                  highlight={(result.direction === 'Long' || result.direction === 'Buy') ? 'success' : 'danger'} 
                />
                
                {result.type === 'Chart' ? (
                  <>
                    <ResultItem label="Timeframe" value={result.timeframe || 'Not detected'} />
                    <ResultItem label="Estimated RR" value={result.rrRatio ? result.rrRatio.toFixed(2) : 'Not detected'} />
                    <ResultItem label="Entry Price" value={result.entryPrice?.toLocaleString() || 'Not detected'} />
                    <ResultItem label="Current Price" value={result.currentPrice?.toLocaleString() || 'Not detected'} />
                    <ResultItem label="Stop Loss" value={result.stopLoss?.toLocaleString() || 'Not detected'} color="danger" />
                    <ResultItem label="Take Profit" value={result.takeProfit?.toLocaleString() || 'Not detected'} color="success" />
                  </>
                ) : (
                  <>
                    <ResultItem label="Lot Size" value={result.lotSize?.toString() || 'Not detected'} />
                    <ResultItem label="Profit/Loss" value={result.netProfit !== null && result.netProfit !== undefined ? `$${result.netProfit.toLocaleString()}` : (result.grossProfit !== null && result.grossProfit !== undefined ? `$${result.grossProfit.toLocaleString()}` : 'Not detected')} color={ (result.netProfit || result.grossProfit || 0) >= 0 ? 'success' : 'danger'} />
                    <ResultItem label="Entry Price" value={result.entryPrice?.toLocaleString() || 'Not detected'} />
                    <ResultItem label="Exit Price" value={result.exitPrice?.toLocaleString() || 'Not detected'} />
                    <ResultItem label="Fee" value={result.fee !== null && result.fee !== undefined ? `-$${Math.abs(result.fee).toLocaleString()}` : '0.00'} color="danger" />
                    <ResultItem label="Swap" value={result.swap !== null && result.swap !== undefined ? `$${result.swap.toLocaleString()}` : '0.00'} />
                    <ResultItem label="Delta/Pips" value={result.pips?.toString() || 'Not detected'} />
                    <ResultItem label="Change %" value={result.percentChange ? `${result.percentChange}%` : 'Not detected'} />
                    <div className="col-span-2 grid grid-cols-2 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                      <ResultItem label="Open Time" value={result.openTime || 'Not detected'} />
                      <ResultItem label="Close Time" value={result.closeTime || 'Not detected'} />
                    </div>
                  </>
                )}
              </div>

              <div className="mt-8 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl space-y-3">
                <div className="flex items-start gap-3">
                  <Info size={16} className="text-zinc-400 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Note: AI analysis is estimated from the image. Please verify these values before saving. 
                      Confidence: {Math.round(result.confidence * 100)}%
                    </p>
                    {result.reasoning && (
                      <p className="text-[10px] text-zinc-400 italic leading-relaxed">
                        AI Reasoning: {result.reasoning}
                      </p>
                    )}
                  </div>
                </div>
                {result.analysisNotes && (
                  <div className="p-3 bg-orange-50 dark:bg-orange-900/10 rounded-xl border border-orange-100 dark:border-orange-900/20">
                    <p className="text-[10px] text-orange-700 dark:text-orange-400 font-medium">
                      Analysis Notes: {result.analysisNotes}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button 
              onClick={handleSaveToJournal}
              className="w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-xl"
            >
              <Save size={20} />
              Save to Trading Journal
            </button>
          </div>

          {/* Calculator Section (Only show for Chart type or if no profit detected) */}
          <div className="space-y-6">
            {(result.type === 'Chart' || (!result.netProfit && !result.grossProfit)) && (
              <div className="glass p-8 rounded-3xl">
                <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                  <Calculator size={24} className="text-zinc-400" />
                  Risk Calculator
                </h3>

                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-2">Account Size ($)</label>
                      <input 
                        type="text" 
                        inputMode="decimal"
                        value={accountSize} 
                        onChange={(e) => setAccountSize(e.target.value.replace(/[^0-9.]/g, ''))}
                        className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-2">Risk per Trade (%)</label>
                      <input 
                        type="text" 
                        inputMode="decimal"
                        value={riskPercent} 
                        onChange={(e) => setRiskPercent(e.target.value.replace(/[^0-9.]/g, ''))}
                        className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-2">Position Size (Units)</label>
                    <input 
                      type="text" 
                      inputMode="decimal"
                      value={positionSize} 
                      onChange={(e) => setPositionSize(e.target.value.replace(/[^0-9.]/g, ''))}
                      placeholder="Optional"
                      className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold"
                    />
                  </div>

                  <div className="pt-6 border-t border-zinc-100 dark:border-zinc-800 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-zinc-500">Risk Amount</span>
                      <span className="text-lg font-bold text-danger">-${(calculatedStats?.riskAmount || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-zinc-500">Potential Reward</span>
                      <span className="text-lg font-bold text-success">+${(calculatedStats?.rewardAmount || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-zinc-500">Risk as % of Account</span>
                      <span className="text-lg font-bold text-zinc-900 dark:text-white">{calculatedStats?.riskPerAccount || 0}%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="glass p-8 rounded-3xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">
              <h4 className="text-sm font-bold mb-4 flex items-center gap-2">
                <CheckCircle2 size={16} />
                {result.type === 'Chart' ? 'Trade Recommendation' : 'Trade Summary'}
              </h4>
              <p className="text-sm opacity-80 leading-relaxed">
                {result.type === 'Chart' 
                  ? (result.rrRatio && result.rrRatio >= 2 
                      ? "This setup has a good Risk/Reward ratio. Ensure your entry criteria are met before executing."
                      : "Caution: The Risk/Reward ratio is below 2. Consider if this trade aligns with your long-term strategy.")
                  : `This was a ${result.direction} trade on ${result.symbol}. ${ (result.netProfit || result.grossProfit || 0) >= 0 ? 'It resulted in a profit.' : 'It resulted in a loss.' }`}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ResultItem({ label, value, color, highlight }: { label: string, value: string, color?: string, highlight?: 'success' | 'danger' }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase text-zinc-500 mb-1">{label}</p>
      <p className={cn(
        "text-lg font-bold tracking-tight",
        color === 'success' ? "text-success" : color === 'danger' ? "text-danger" : "",
        highlight === 'success' ? "text-success" : highlight === 'danger' ? "text-danger" : ""
      )}>
        {value}
      </p>
    </div>
  );
}

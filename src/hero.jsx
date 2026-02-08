import { useState, useRef } from "react";
import "./styles.css";

const sleep = ms => new Promise(r => setTimeout(r, ms));

export default function Hero() {
  const [sprites, setSprites] = useState([
    { x: 200, y: 200, rotation: 0, bubble: null, script: [] }
  ]);
  const [active, setActive] = useState(0);
  const [running, setRunning] = useState(false);

  const spritesRef = useRef(sprites);
  spritesRef.current = sprites;

  const dragging = useRef(null);
  const collisionDetected = useRef({});

  const moveRef = useRef();
  const turnRef = useRef();
  const gotoXRef = useRef();
  const gotoYRef = useRef();
  const sayTextRef = useRef();
  const saySecRef = useRef();
  const thinkTextRef = useRef();
  const thinkSecRef = useRef();
  const repeatRef = useRef();

  // Sprite dragging on stage
  const handleMouseDown = (e, i) => {
    e.stopPropagation();
    
    dragging.current = {
      i,
      startX: e.clientX,
      startY: e.clientY,
      origX: spritesRef.current[i].x,
      origY: spritesRef.current[i].y
    };

    const move = ev => {
      if (!dragging.current) return;

      const dx = ev.clientX - dragging.current.startX;
      const dy = ev.clientY - dragging.current.startY;

      setSprites(prev => {
        const next = [...prev];
        const newX = dragging.current.origX + dx;
        const newY = dragging.current.origY + dy;
        
       
        const minX = 1;
        const maxX = 700;
        const minY = 1;
        const maxY = 210;
        
        next[dragging.current.i].x = Math.max(minX, Math.min(maxX, newX));
        next[dragging.current.i].y = Math.max(minY, Math.min(maxY, newY));
        return next;
      });
    };

    const up = () => {
      dragging.current = null;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };

    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  // Collision detection
  const checkCollision = () => {
    setSprites(prev => {
      const next = [...prev];
      let swapped = false;
      
      for (let i = 0; i < next.length; i++) {
        for (let j = i + 1; j < next.length; j++) {
          const dx = next[i].x - next[j].x;
          const dy = next[i].y - next[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          const pairKey = `${i}-${j}`;
          
          if (dist < 60) {
            if (!collisionDetected.current[pairKey]) {
              // Collision detected for first time, then do swap
              const temp = [...next[i].script];
              next[i].script = [...next[j].script];
              next[j].script = temp;
              collisionDetected.current[pairKey] = true;
              swapped = true;
            }
          } else {
            // Reset collision flag when sprites move apart
            collisionDetected.current[pairKey] = false;
          }
        }
      }
      
      return swapped ? next : prev;
    });
  };

  const execBlock = async (i, block) => {
    return new Promise(resolve => {
      setSprites(prev => {
        const next = [...prev];
        const s = next[i];

        if (block.type === "move") {
          const rad = (s.rotation * Math.PI) / 180;
          const newX = s.x + Math.cos(rad) * block.value;
          const newY = s.y + Math.sin(rad) * block.value;
          
          // Boundary checking 
          const minX = 1;
          const maxX = 700;
          const minY = 1;
          const maxY = 210;
          
          s.x = Math.max(minX, Math.min(maxX, newX));
          s.y = Math.max(minY, Math.min(maxY, newY));
        }

        if (block.type === "turn") {
          s.rotation += block.value;
        }

        if (block.type === "goto") {
          const minX = 1;
        const maxX = 700;
        const minY = 1;
        const maxY = 210;
          
          s.x = Math.max(minX, Math.min(maxX, block.x));
          s.y = Math.max(minY, Math.min(maxY, block.y));
        }

        if (block.type === "say" || block.type === "think") {
          s.bubble = { text: block.text, type: block.type };

          setTimeout(() => {
            setSprites(p => {
              const n = [...p];
              if (n[i]) {
                n[i].bubble = null;
              }
              return n;
            });
          }, block.sec * 1000);
        }

        return next;
      });

      setTimeout(() => {
        checkCollision();
        resolve();
      }, 100);
    });
  };

  // Run for a sprite
  const runScript = async (i, script) => {
    if (!script || script.length === 0) return;

    // Check if there's a repeat block
    const repeatBlock = script.find(b => b.type === "repeat");
    const blocksToExecute = script.filter(b => b.type !== "repeat");

    if (repeatBlock && blocksToExecute.length > 0) {
      // If there's a repeat block, repeat all other blocks
      const timesToRepeat = repeatBlock.times || 1;
      
      for (let k = 0; k < timesToRepeat; k++) {
        for (let block of blocksToExecute) {
          await execBlock(i, block);
          await sleep(400);
        }
      }
    } else {
      // No repeat block, just execute all blocks once
      for (let block of blocksToExecute) {
        await execBlock(i, block);
        await sleep(400);
      }
    }
  };

  // Play all sprite
  const play = async () => {
    if (running) return;
    setRunning(true);
    
    // Reset collision flags
    collisionDetected.current = {};

    const currentSprites = [...spritesRef.current];
    
    await Promise.all(
      currentSprites.map((s, i) => {
        if (s.script && s.script.length > 0) {
          return runScript(i, s.script);
        }
        return Promise.resolve();
      })
    );

    setRunning(false);
  };

  // Add block to script by drag
  const addScript = block => {
    setSprites(prev =>
      prev.map((s, i) =>
        i === active ? { ...s, script: [...s.script, block] } : s
      )
    );
  };

  // Add new sprite
  const addSprite = () => {
    const newIndex = sprites.length;
    setSprites(prev => [
      ...prev,
      { 
        x: 100 + (newIndex * 50), 
        y: 100 + (newIndex * 50), 
        rotation: 0, 
        bubble: null, 
        script: [] 
      }
    ]);
    setActive(newIndex);
  };

  // Clear script
  const clearScript = () => {
    setSprites(prev =>
      prev.map((s, i) =>
        i === active ? { ...s, script: [] } : s
      )
    );
  };

  const activeSprite = sprites[active] || sprites[0];

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="sprite-header">
          <h3> Sprites</h3>
          <div className="sprite-list">
            {sprites.map((_, i) => (
              <button
                key={i}
                className={`sprite-btn ${i === active ? "active" : ""}`}
                onClick={() => setActive(i)}
              >
                Sprite {i + 1}
              </button>
            ))}
          </div>
          <button className="add-btn" onClick={addSprite}>
            + Add New Sprite
          </button>
        </div>

        <div className="blocks-container">
          <div className="cat-title motion">🚀 Motion</div>

          <div
            className="block motion-b"
            draggable
            onDragEnd={() => {
              addScript({ 
                type: "move", 
                value: +(moveRef.current?.value || 10) 
              });
            }}
            onClick={() => {
              execBlock(active, {
                type: "move",
                value: +(moveRef.current?.value || 10)
              });
            }}
          >
            Move <input ref={moveRef} defaultValue="10" onClick={(e) => e.stopPropagation()} /> steps
          </div>

          <div
            className="block motion-b"
            draggable
            onDragEnd={() => {
              addScript({ 
                type: "turn", 
                value: +(turnRef.current?.value || 15) 
              });
            }}
            onClick={() => {
              execBlock(active, {
                type: "turn",
                value: +(turnRef.current?.value || 15)
              });
            }}
          >
            Turn <input ref={turnRef} defaultValue="15" onClick={(e) => e.stopPropagation()} /> degrees
          </div>

          <div
            className="block motion-b"
            draggable
            onDragEnd={() => {
              addScript({
                type: "goto",
                x: +(gotoXRef.current?.value || 0),
                y: +(gotoYRef.current?.value || 0)
              });
            }}
            onClick={() => {
              execBlock(active, {
                type: "goto",
                x: +(gotoXRef.current?.value || 0),
                y: +(gotoYRef.current?.value || 0)
              });
            }}
          >
            Go to x:
            <input ref={gotoXRef} defaultValue="0" onClick={(e) => e.stopPropagation()} />
            y:
            <input ref={gotoYRef} defaultValue="0" onClick={(e) => e.stopPropagation()} />
          </div>

          <div className="cat-title control">🔄 Control</div>

          <div
            className="block control-b"
            draggable
            onDragEnd={() => {
              addScript({ 
                type: "repeat", 
                times: +(repeatRef.current?.value || 5) 
              });
            }}
          >
            Repeat <input ref={repeatRef} defaultValue="5" onClick={(e) => e.stopPropagation()} /> times
          </div>

          <div className="cat-title looks">💬 Looks</div>

          <div
            className="block looks-b"
            draggable
            onDragEnd={() => {
              addScript({
                type: "say",
                text: sayTextRef.current?.value || "Hello!",
                sec: +(saySecRef.current?.value || 2)
              });
            }}
            onClick={() => {
              execBlock(active, {
                type: "say",
                text: sayTextRef.current?.value || "Hello!",
                sec: +(saySecRef.current?.value || 2)
              });
            }}
          >
            Say <input ref={sayTextRef} defaultValue="Hello!" onClick={(e) => e.stopPropagation()} />
            for <input ref={saySecRef} defaultValue="2" onClick={(e) => e.stopPropagation()} /> s
          </div>

          <div
            className="block looks-b"
            draggable
            onDragEnd={() => {
              addScript({
                type: "think",
                text: thinkTextRef.current?.value || "Hmm...",
                sec: +(thinkSecRef.current?.value || 2)
              });
            }}
            onClick={() => {
              execBlock(active, {
                type: "think",
                text: thinkTextRef.current?.value || "Hmm...",
                sec: +(thinkSecRef.current?.value || 2)
              });
            }}
          >
            Think <input ref={thinkTextRef} defaultValue="Hmm..." onClick={(e) => e.stopPropagation()} />
            for <input ref={thinkSecRef} defaultValue="2" onClick={(e) => e.stopPropagation()} /> s
          </div>
        </div>
      </div>

      <div className="main-view">
        <div className="top-bar">
          <button className="play-btn" onClick={play} disabled={running}>
            {running ? "⏸ Running..." : "▶ Play"}
          </button>
          <button className="clear-btn" onClick={clearScript}>
            🗑️ Clear Script
          </button>
        </div>

        <div className="stage">
          {sprites.map((s, i) => (
            <div
              key={i}
              className="sprite-entity"
              onMouseDown={e => handleMouseDown(e, i)}
              style={{
                left: s.x,
                top: s.y,
                transform: `rotate(${s.rotation}deg)`,
                zIndex: i === active ? 10 : 1
              }}
            >
              {s.bubble && (
                <div
                  className={
                    s.bubble.type === "say" ? "say-bubble" : "think-bubble"
                  }
                >
                  {s.bubble.text}
                </div>
              )}
              <span className="cat-emoji">🐱</span>
            </div>
          ))}
        </div>

        <div className="script-area">
          <h3>📝 Script for Sprite {active + 1}</h3>
          <div className="script-list">
            {activeSprite.script.length === 0 ? (
              <div className="empty-script">
                Drag blocks here to build your script
              </div>
            ) : (
              activeSprite.script.map((b, i) => (
                <div key={i} className={`script-item ${b.type}-block`}>
                  {b.type === "move" && `Move ${b.value} steps`}
                  {b.type === "turn" && `Turn ${b.value} degrees`}
                  {b.type === "goto" && `Go to x:${b.x} y:${b.y}`}
                  {b.type === "say" && `Say "${b.text}" for ${b.sec}s`}
                  {b.type === "think" && `Think "${b.text}" for ${b.sec}s`}
                  {b.type === "repeat" && `Repeat ${b.times} times`}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
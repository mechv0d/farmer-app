import { useEffect, useState, useCallback, useRef } from 'react';
import { getPlayerHierarchyRoot } from '../molot/playerHierarchy';
import { readNumberProperty } from '../molot/DataNodeHelper';

interface MoneyAnimation {
  from: number;
  to: number;
  startTime: number;
  duration: number;
}

export function useMoneySync() {
  const [money, setMoney] = useState(1000);
  const [displayMoney, setDisplayMoney] = useState(1000);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationRef = useRef<MoneyAnimation | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastKnownMoney = useRef(1000);

  // Lerp function for smooth animation
  const lerp = (start: number, end: number, t: number): number => {
    return start + (end - start) * t;
  };

  // Animation loop
  const animate = useCallback(() => {
    if (!animationRef.current) return;

    const now = Date.now();
    const elapsed = now - animationRef.current.startTime;
    const progress = Math.min(elapsed / animationRef.current.duration, 1);

    // Easing function for smooth animation
    const easeOutQuart = (t: number): number => {
      return 1 - Math.pow(1 - t, 4);
    };

    const easedProgress = easeOutQuart(progress);
    const currentDisplayMoney = lerp(animationRef.current.from, animationRef.current.to, easedProgress);
    
    setDisplayMoney(Math.round(currentDisplayMoney));

    if (progress < 1) {
      animationFrameRef.current = requestAnimationFrame(animate);
    } else {
      animationRef.current = null;
      animationFrameRef.current = null;
      setIsAnimating(false);
    }
  }, []);

  // Start new animation when money changes
  const startAnimation = useCallback((from: number, to: number) => {
    // Cancel existing animation
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // Only animate if there's a significant change
    if (Math.abs(to - from) > 0) {
      setIsAnimating(true);
      animationRef.current = {
        from,
        to,
        startTime: Date.now(),
        duration: 600 // 600ms animation duration
      };
      animate();
    } else {
      setDisplayMoney(to);
      setIsAnimating(false);
    }
  }, [animate]);

  // Update actual money from DataNode
  const updateMoney = useCallback(() => {
    const root = getPlayerHierarchyRoot();
    const stats = root.getPath(['Player', 'Stats']);
    if (stats) {
      const currentMoney = readNumberProperty(stats, 'Money', 0);
      
      // Only update if money actually changed
      if (currentMoney !== lastKnownMoney.current) {
        setMoney(currentMoney);
        startAnimation(lastKnownMoney.current, currentMoney);
        lastKnownMoney.current = currentMoney;
      }
    }
  }, [startAnimation]);

  // Initialize money
  useEffect(() => {
    updateMoney();
  }, [updateMoney]);

  // Set up frequent money updates (every 100ms)
  useEffect(() => {
    const interval = setInterval(updateMoney, 100); // Increased from 500ms to 100ms
    return () => clearInterval(interval);
  }, [updateMoney]);

  // Cleanup animation on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return { 
    money: displayMoney, // Use animated display money
    actualMoney: money,   // Actual money for calculations
    isAnimating,         // Animation state for UI
    updateMoney 
  };
}

import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, StatusBar, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SPACESHIP_WIDTH = 50;
const SPACESHIP_HEIGHT = 65;
const ASTEROID_SIZE = 30;

const FALL_SPEED = 6.5; 
const GAME_TICK = 16; 

export default function App() {
  const [gameStarted, setGameStarted] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0); 
  const [totalRuns, setTotalRuns] = useState(0); 
  
  const [shipX, setShipX] = useState(SCREEN_WIDTH / 2 - SPACESHIP_WIDTH / 2);
  const shipY = SCREEN_HEIGHT - 260; 

  const [asteroids, setAsteroids] = useState([
    { id: 1, x: Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE), y: -100 },
    { id: 2, x: Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE), y: -300 },
  ]);

  const gameLoopRef = useRef(null);

  // Load High Score AND Total Runs from storage on app launch
  useEffect(() => {
    const loadGameData = async () => {
      try {
        const storedHighScore = await AsyncStorage.getItem('highScore');
        if (storedHighScore !== null) {
          setHighScore(parseInt(storedHighScore, 10));
        }
        const storedRuns = await AsyncStorage.getItem('totalRuns');
        if (storedRuns !== null) {
          setTotalRuns(parseInt(storedRuns, 10));
        }
      } catch (error) {
        console.error('Failed to load game data:', error);
      }
    };
    loadGameData();
  }, []);

  const triggerStartSequence = async () => {
    setGameStarted(true);
    setGameOver(false);
    setScore(0);
    setShipX(SCREEN_WIDTH / 2 - SPACESHIP_WIDTH / 2);
    setAsteroids([
      { id: 1, x: Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE), y: -100 },
      { id: 2, x: Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE), y: -300 },
    ]);
    
    // Increment total runs count and save it to phone memory immediately
    const nextRunsValue = totalRuns + 1;
    setTotalRuns(nextRunsValue);
    try {
      await AsyncStorage.setItem('totalRuns', nextRunsValue.toString());
    } catch (e) {
      console.error('Failed to save total runs:', e);
    }

    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCountdown(null);
    }
  }, [countdown]);

  const moveLeft = () => {
    if (!gameOver && gameStarted && countdown === null) {
      setShipX((prevX) => Math.max(15, prevX - 35));
    }
  };

  const moveRight = () => {
    if (!gameOver && gameStarted && countdown === null) {
      setShipX((prevX) => Math.min(SCREEN_WIDTH - SPACESHIP_WIDTH - 15, prevX + 35));
    }
  };

  useEffect(() => {
    if (gameStarted && !gameOver && countdown === null) {
      gameLoopRef.current = setInterval(() => {
        setAsteroids((prevAsteroids) =>
          prevAsteroids.map((ast) => {
            let nextY = ast.y + FALL_SPEED;
            let nextX = ast.x;

            if (nextY > SCREEN_HEIGHT) {
              nextY = -50;
              nextX = Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE);
              setScore((prevScore) => {
                const newScore = prevScore + 1;
                if (newScore > highScore) {
                  AsyncStorage.setItem('highScore', newScore.toString());
                  setHighScore(newScore);
                }
                return newScore;
              });
            }
            return { ...ast, x: nextX, y: nextY };
          })
        );
      }, GAME_TICK);
    }

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [gameStarted, gameOver, countdown, highScore]);

  useEffect(() => {
    if (gameStarted && !gameOver && countdown === null) {
      const shipLeft = shipX;
      const shipRight = shipX + SPACESHIP_WIDTH;
      const shipTop = shipY;
      const shipBottom = shipY + SPACESHIP_HEIGHT;

      asteroids.forEach((ast) => {
        const astLeft = ast.x;
        const astRight = ast.x + ASTEROID_SIZE;
        const astTop = ast.y;
        const astBottom = ast.y + ASTEROID_SIZE;

        if (
          astRight > shipLeft &&
          astLeft < shipRight &&
          astBottom > shipTop &&
          astTop < shipBottom
        ) {
          setGameOver(true);
          if (gameLoopRef.current) clearInterval(gameLoopRef.current);
        }
      });
    }
  }, [shipX, asteroids, gameStarted, gameOver, countdown]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {!gameStarted && (
        <View style={styles.menuContainer}>
          <Text style={styles.menuTitle}>SPACE ESCAPE</Text>
          <Text style={styles.menuSubtitle}>RUNNER</Text>

          {/* Premium Blue & Cyan Rocket Graphic */}
          <View style={styles.menuRocketContainer}>
            <View style={styles.menuRocketTip} />
            <View style={styles.menuRocketBody}>
              <View style={styles.menuRocketWindow} />
            </View>
            <View style={styles.menuWingLeft} />
            <View style={styles.menuWingRight} />
          </View>

          <View style={styles.recordsPanel}>
            <Text style={styles.panelTitle}>PILOT PROFILE RECORDS</Text>
            <View style={styles.panelGrid}>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>HIGH SCORE</Text>
                <Text style={styles.gridValue}>{highScore}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>TOTAL RUNS</Text>
                <Text style={styles.gridValue}>{totalRuns}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity style={styles.launchButton} onPress={triggerStartSequence}>
            <Text style={styles.launchButtonText}>LAUNCH VEHICLE</Text>
          </TouchableOpacity>
        </View>
      )}

      {gameStarted && (
        <View style={styles.playContainer}>
          
          {/* Positioned Score Layout Block (Shifted Down Safely) */}
          <View style={styles.hudContainer}>
            <Text style={styles.hudScoreText}>SCORE: {score}</Text>
          </View>

          {countdown === null && asteroids.map((ast) => (
            <View key={ast.id} style={[styles.asteroidCircle, { left: ast.x, top: ast.y }]} />
          ))}

          {/* Controlled Spaceship Rocket Body */}
          <View style={[styles.gameRocketContainer, { left: shipX, top: shipY }]}>
            <View style={styles.menuRocketTip} />
            <View style={styles.menuRocketBody}>
              <View style={styles.menuRocketWindow} />
            </View>
            <View style={styles.menuWingLeft} />
            <View style={styles.menuWingRight} />
          </View>

          {countdown !== null && (
            <View style={styles.countdownContainer}>
              <Text style={styles.countdownText}>{countdown > 0 ? countdown : 'GO!'}</Text>
            </View>
          )}

          {gameOver && (
            <View style={styles.gameOverContainer}>
              <Text style={styles.gameOverTitle}>GAME OVER</Text>
              <Text style={styles.finalScoreText}>Final Score: {score}</Text>
              <View style={styles.missionLog}>
                <Text style={styles.logTitle}>MISSION LOG SUMMARY</Text>
                <Text style={styles.logLine}>Asteroids Evaded: {score}</Text>
              </View>
              <TouchableOpacity style={styles.modalButtonPrimary} onPress={triggerStartSequence}>
                <Text style={styles.modalButtonText}>PLAY AGAIN</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalButtonSecondary} onPress={() => setGameStarted(false)}>
                <Text style={styles.modalButtonText}>MAIN MENU</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.controlsContainer}>
            <TouchableOpacity activeOpacity={0.7} style={styles.controlButton} onPress={moveLeft}>
              <Text style={styles.controlButtonText}>◀ Move Left</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} style={styles.controlButton} onPress={moveRight}>
              <Text style={styles.controlButtonText}>Move Right ▶</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0d1a',
  },
  menuContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },
  menuTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 3,
  },
  menuSubtitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#5c6bc0',
    letterSpacing: 6,
    marginTop: 4,
    marginBottom: 30,
  },
  menuRocketContainer: {
    width: 70,
    height: 90,
    alignItems: 'center',
    marginBottom: 40,
  },
  menuRocketTip: {
    width: 0,
    height: 0,
    borderLeftWidth: 16,
    borderRightWidth: 16,
    borderBottomWidth: 22,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#00e5ff',
  },
  menuRocketBody: {
    width: 32,
    height: 48,
    backgroundColor: '#2979ff',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  menuRocketWindow: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ffffff',
  },
  menuWingLeft: {
    position: 'absolute',
    bottom: 10,
    left: 4,
    width: 12,
    height: 24,
    backgroundColor: '#1565c0',
    borderTopLeftRadius: 12,
  },
  menuWingRight: {
    position: 'absolute',
    bottom: 10,
    right: 4,
    width: 12,
    height: 24,
    backgroundColor: '#1565c0',
    borderTopRightRadius: 12,
  },
  recordsPanel: {
    width: '100%',
    backgroundColor: '#12162b',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#232946',
    padding: 20,
    marginBottom: 40,
  },
  panelTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#7c8ba1',
    textAlign: 'center',
    letterSpacing: 1.5,
    marginBottom: 15,
  },
  panelGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  gridItem: {
    alignItems: 'center',
  },
  gridLabel: {
    fontSize: 10,
    color: '#5c6bc0',
    fontWeight: '700',
  },
  gridValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00e5ff',
    marginTop: 4,
  },
  launchButton: {
    backgroundColor: '#651fff',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
  },
  launchButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  playContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  hudContainer: {
    marginTop: 55, // Shifts Score block safely below the phone camera hole / clock area
    alignItems: 'flex-start',
  },
  hudScoreText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
  countdownContainer: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  countdownText: {
    fontSize: 72,
    fontWeight: '900',
    color: '#00e5ff',
  },
  gameRocketContainer: {
    position: 'absolute',
    width: SPACESHIP_WIDTH,
    height: SPACESHIP_HEIGHT,
    alignItems: 'center',
  },
  asteroidCircle: {
    position: 'absolute',
    width: ASTEROID_SIZE,
    height: ASTEROID_SIZE,
    borderRadius: ASTEROID_SIZE / 2,
    backgroundColor: '#ff5252',
  },
  gameOverContainer: {
    position: 'absolute',
    top: '20%',
    left: '8%',
    right: '8%',
    backgroundColor: '#12162b',
    borderWidth: 1,
    borderColor: '#ff5252',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    zIndex: 20,
  },
  gameOverTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ff5252',
    letterSpacing: 2,
  },
  finalScoreText: {
    fontSize: 20,
    color: '#ffffff',
    marginVertical: 10,
    fontWeight: 'bold',
  },
  missionLog: {
    width: '100%',
    backgroundColor: '#0a0d1a',
    borderRadius: 10,
    padding: 15,
    marginVertical: 15,
  },
  logTitle: {
    fontSize: 11,
    color: '#7c8ba1',
    fontWeight: 'bold',
    marginBottom: 6,
  },
  logLine: {
    color: '#ffffff',
    fontSize: 14,
  },
  modalButtonPrimary: {
    backgroundColor: '#651fff',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  modalButtonSecondary: {
    backgroundColor: 'transparent',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232946',
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  controlButton: {
    backgroundColor: '#12162b',
    borderWidth: 1,
    borderColor: '#232946',
    paddingVertical: 16,
    width: '45%',
    borderRadius: 12,
    alignItems: 'center',
  },
  controlButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});
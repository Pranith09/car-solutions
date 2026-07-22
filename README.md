# Drunk and Drive Simulation 🚗💨

A highly interactive 3D web application built with **React**, **Three.js**, and **React Three Fiber**. This project simulates an electrochemical gas sensor (ignition interlock device) inside a photorealistic car interior. 

## Features
- 🏎️ **Photorealistic 3D Rendering**: Integrates an external `.glb`/`.gltf` car model with physically-based rendering (PBR) lighting using Drei Environments.
- 💨 **Continuous Particle System**: A custom physics-based smoke simulation that continuously emits from the driver dummy toward the sensor with randomized lifespans.
- 🎛️ **Leva UI Controls**: A sleek, real-time control panel allowing you to precisely position, rotate, and scale the dummy and sensor on the fly.
- 🌙 **Cinematic Aesthetics**: Modern overlay UI with glowing sensor indicators and flashing dashboard warnings.

## Prerequisites
- [Node.js](https://nodejs.org/) installed on your machine.
- A 3D model file for the car.

## Installation

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd <your-repo-folder>
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Add the 3D Model**:
   This project relies on a 3D model of a car to run. 
   - Download a free car model from a platform like [Sketchfab](https://sketchfab.com).
   - Ensure you download the **glTF** format.
   - Extract the downloaded zip file and place all of its contents (e.g., `scene.gltf`, `scene.bin`, and the `textures/` folder) directly into the `public/` directory of this project.

## Running the App

Start the Vite development server:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`. 

## Built With
- [React](https://reactjs.org/)
- [Vite](https://vitejs.dev/)
- [Three.js](https://threejs.org/)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber/getting-started/introduction)
- [React Three Drei](https://github.com/pmndrs/drei)
- [Leva](https://github.com/pmndrs/leva)

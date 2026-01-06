import React, { useState } from 'react';
import './App.css';

const ESTADOS = {
  S: { nombre: 'Subida', color: '#3498db' },      // Azul
  I: { nombre: 'Inducción', color: '#f39c12' },   // Naranja
  P: { nombre: 'Perforación', color: '#27ae60' }, // Verde
  B: { nombre: 'Bajada', color: '#e74c3c' },     // Rojo
  D: { nombre: 'Descanso', color: '#95a5a6' },   // Gris
  '-': { nombre: 'Vacío', color: '#ffffff' }
};

function App() {
  const [trabajo, setTrabajo] = useState(14);
  const [descanso, setDescanso] = useState(7);
  const [induccion, setInduccion] = useState(3);
  const [diasPerforacion, setDiasPerforacion] = useState(90);
  const [cronograma, setCronograma] = useState(null);
  const [errores, setErrores] = useState([]);

  const calcularCronograma = () => {
    const ciclo = trabajo + descanso;
    const totalDias = diasPerforacion + 50; // margen extra para bajadas
    const grid = {
      S1: Array(totalDias).fill('-'),
      S2: Array(totalDias).fill('-'),
      S3: Array(totalDias).fill('-')
    };

    let alerts = [];

    // Supervisor 1: inicia inmediatamente
    let dia = 0;
    grid.S1[dia] = 'S';
    dia++;
    for (let i = 0; i < induccion; i++) {
      if (dia < totalDias) grid.S1[dia] = 'I';
      dia++;
    }
    while (dia < diasPerforacion) {
      for (let j = 0; j < trabajo && dia < diasPerforacion; j++) {
        grid.S1[dia] = 'P';
        dia++;
      }
      grid.S1[dia] = 'B';
      dia++;
      for (let j = 0; j < descanso && dia < totalDias; j++) {
        grid.S1[dia] = 'D';
        dia++;
      }
      if (dia < diasPerforacion) {
        grid.S1[dia] = 'S';
        dia++;
      }
    }

    // Supervisor 2: entra después de (trabajo + induccion) días del S1
    const entradaS2 = trabajo + induccion;
    dia = entradaS2;
    if (dia < totalDias) grid.S2[dia] = 'S';
    dia++;
    for (let i = 0; i < induccion; i++) {
      if (dia < totalDias) grid.S2[dia] = 'I';
      dia++;
    }
    while (dia < diasPerforacion + trabajo) {
      for (let j = 0; j < trabajo && dia < diasPerforacion + trabajo; j++) {
        if (dia < diasPerforacion) grid.S2[dia] = 'P';
        dia++;
      }
      if (dia < totalDias) grid.S2[dia] = 'B';
      dia++;
      for (let j = 0; j < descanso && dia < totalDias; j++) {
        grid.S2[dia] = 'D';
        dia++;
      }
      if (dia < diasPerforacion) {
        grid.S2[dia] = 'S';
        dia++;
      }
    }

    // Supervisor 3: entra cuando haya riesgo de solo 1 perforando
    let s3Inicio = -1;
    for (let d = 0; d < totalDias; d++) {
      let perforando = 0;
      if (grid.S1[d] === 'P') perforando++;
      if (d >= entradaS2 && grid.S2[d] === 'P') perforando++;
      if (perforando === 1 && s3Inicio === -1) {
        s3Inicio = d + 3; // anticipa entrada
        break;
      }
    }

    if (s3Inicio !== -1 && s3Inicio < totalDias) {
      dia = s3Inicio;
      grid.S3[dia] = 'S';
      dia++;
      for (let i = 0; i < induccion; i++) {
        if (dia < totalDias) grid.S3[dia] = 'I';
        dia++;
      }
      while (dia < diasPerforacion + trabajo) {
        for (let j = 0; j < trabajo && dia < diasPerforacion + trabajo; j++) {
          if (dia < diasPerforacion) grid.S3[dia] = 'P';
          dia++;
        }
        if (dia < totalDias) grid.S3[dia] = 'B';
        dia++;
        for (let j = 0; j < descanso && dia < totalDias; j++) {
          grid.S3[dia] = 'D';
          dia++;
        }
        if (dia < diasPerforacion) {
          grid.S3[dia] = 'S';
          dia++;
        }
      }
    }

    // Recortar al día necesario
    const diasMostrar = Math.max(diasPerforacion + 20, 100);
    const finalGrid = {
      S1: grid.S1.slice(0, diasMostrar),
      S2: grid.S2.slice(0, diasMostrar),
      S3: grid.S3.slice(0, diasMostrar)
    };

    // Validaciones
    let conteoPerforando = Array(diasMostrar).fill(0);
    for (let d = 0; d < diasMostrar; d++) {
      if (finalGrid.S1[d] === 'P') conteoPerforando[d]++;
      if (finalGrid.S2[d] === 'P') conteoPerforando[d]++;
      if (finalGrid.S3[d] === 'P') conteoPerforando[d]++;
    }

    let hasThree = conteoPerforando.some(c => c > 2);
    let hasOneAfterS3 = false;
    let s3Activo = s3Inicio !== -1;
    for (let d = 0; d < diasMostrar; d++) {
      if (s3Activo && conteoPerforando[d] === 1 && d > s3Inicio + induccion + trabajo) {
        hasOneAfterS3 = true;
      }
    }

    if (hasThree) alerts.push("⚠️ Hay días con 3 supervisores perforando simultáneamente");
    if (hasOneAfterS3) alerts.push("⚠️ Hay días con solo 1 supervisor perforando después de entrada de S3");

    setCronograma({ grid: finalGrid, conteo: conteoPerforando, dias: diasMostrar });
    setErrores(alerts);
  };

  return (
    <div className="App">
      <h1>Cronograma de Supervisores de Perforación</h1>

      <div className="config">
        <div>
          <label>Régimen de trabajo (días):</label>
          <input
            type="number"
            min="1"
            value={trabajo}
            onChange={(e) => setTrabajo(Number(e.target.value))}
          />
        </div>
        <div>
          <label>Días de descanso:</label>
          <input
            type="number"
            min="1"
            value={descanso}
            onChange={(e) => setDescanso(Number(e.target.value))}
          />
        </div>
        <div>
          <label>Días de inducción (1-5):</label>
          <input
            type="number"
            min="1"
            max="5"
            value={induccion}
            onChange={(e) => setInduccion(Number(e.target.value))}
          />
        </div>
        <div>
          <label>Total días de perforación requeridos:</label>
          <input
            type="number"
            min="1"
            value={diasPerforacion}
            onChange={(e) => setDiasPerforacion(Number(e.target.value))}
          />
        </div>
        <button onClick={calcularCronograma}>Calcular Cronograma</button>
      </div>

      {errores.length > 0 && (
        <div className="alertas">
          {errores.map((e, i) => (
            <div key={i} className="alerta">{e}</div>
          ))}
        </div>
      )}

      {cronograma && (
        <div className="tabla-container">
          <table className="cronograma-table">
            <thead>
              <tr>
                <th>Día</th>
                {[...Array(cronograma.dias)].map((_, i) => (
                  <th key={i}>{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>S1</strong></td>
                {cronograma.grid.S1.map((estado, i) => (
                  <td key={i} style={{ backgroundColor: ESTADOS[estado].color, color: estado === '-' ? '#000' : '#fff' }}>
                    <strong>{estado}</strong>
                  </td>
                ))}
              </tr>
              <tr>
                <td><strong>S2</strong></td>
                {cronograma.grid.S2.map((estado, i) => (
                  <td key={i} style={{ backgroundColor: ESTADOS[estado].color, color: estado === '-' ? '#000' : '#fff' }}>
                    <strong>{estado}</strong>
                  </td>
                ))}
              </tr>
              <tr>
                <td><strong>S3</strong></td>
                {cronograma.grid.S3.map((estado, i) => (
                  <td key={i} style={{ backgroundColor: ESTADOS[estado].color, color: estado === '-' ? '#000' : '#fff' }}>
                    <strong>{estado}</strong>
                  </td>
                ))}
              </tr>
              <tr>
                <td><strong>Perforando</strong></td>
                {cronograma.conteo.map((num, i) => (
                  <td
                    key={i}
                    style={{
                      backgroundColor: num !== 2 ? '#e74c3c' : '#27ae60',
                      color: '#fff',
                      fontWeight: 'bold'
                    }}
                  >
                    {num}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>

          <div className="leyenda">
            <h3>Leyenda:</h3>
            {Object.entries(ESTADOS).map(([key, val]) => (
              <span key={key} style={{ backgroundColor: val.color, padding: '5px 10px', margin: '0 5px', color: key === '-' ? '#000' : '#fff' }}>
                <strong>{key}</strong>: {val.nombre}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
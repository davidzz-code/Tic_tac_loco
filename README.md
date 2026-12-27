# Tic Tac Loco

Tic Tac Loco es una versión moderna del clásico juego de "*Tic Tac Toe*" o "*Tres en raya*" en español. Se trata de una versión mucho más complicada y estratégica, que ofrece una experiencia de juego más desafiante.

Este proyecto está construido con React, Vite y Tailwind CSS, y se puede instalar como app (PWA). Tiene modo contra la IA (un motor minimax propio que se ejecuta en el navegador, con tres dificultades), dos jugadores en el mismo dispositivo y partidas online por código de sala (servidor Socket.io en Fly.io).

![Vista previa del juego](/client/public/assets/game_mockup.webp)

![Vista previa del menú principal](/client/public/assets/menu_mockup.webp)

## Tabla de Contenidos

- [Características](#características)
- [Instalación](#instalación)
- [Uso](#uso)
- [Reglas del Juego](#reglas-del-juego)
- [Contribuciones](#contribuciones)

## Características

- Contra la IA (fácil, medio y difícil), sin conexión y sin servidor
- Dos jugadores en el mismo dispositivo
- Online con un amigo mediante código de sala, con revancha por acuerdo
- Partida guiada para aprender las reglas, y guía de "Cómo jugar"
- Estadísticas y logros guardados en el dispositivo
- Sonidos, vibración y animaciones de trazo; español e inglés
- Pensado para móvil e instalable como app; funciona sin conexión

## Instalación

1. Clona el repositorio:
    ```sh
    git clone https://github.com/tu-usuario/tic-tac-loco.git
    cd tic-tac-loco/client
    ```

2. Instala las dependencias:
    ```sh
    npm install
    ```

3. Inicia el servidor de desarrollo:
    ```sh
    npm run dev
    ```

4. Para jugar online en local, arranca también el servidor en otra terminal:
    ```sh
    cd ../server
    npm install
    npm start
    ```
    El cliente se conecta a `http://localhost:3000` (o a `VITE_SERVER_URL` si está definida).

## Scripts del cliente

- `npm run dev`: servidor de desarrollo
- `npm run build` / `npm run preview`: build de producción y previsualización
- `npm test`: tests de la lógica (Vitest)
- `npm run lint`: ESLint

## Uso

1. Abre tu navegador y navega a `http://localhost:5173`.
2. Elige un modo: 1 jugador (contra la IA), 2 jugadores u Online.
3. Sigue las instrucciones en pantalla para jugar.

## Reglas del Juego

- El objetivo es conseguir tres en raya en el tablero principal.
- Cada tablero pequeño funciona como un juego regular de Tic Tac Toe.
- Ganar un tablero pequeño bloquea esa posición en el tablero principal con tu símbolo.
- Tu movimiento determina dónde jugará tu oponente a continuación.
- Si te envían a un tablero bloqueado, puedes elegir cualquier posición libre en el tablero principal.

## Contribuciones

Las contribuciones son bienvenidas! Abre un issue o envía un pull request para cualquier mejora o corrección de errores.

## Licencia

Este proyecto está licenciado bajo la Licencia MIT.

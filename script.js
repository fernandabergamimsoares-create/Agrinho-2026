let scene, camera, renderer, harvester;
let harvestables = [];
let score = 0;
let harvestedCount = 0;
let totalCorn = 0;
const keys = { forward: false, back: false, left: false, right: false };
const values = { velocity: 0 };
const maxSpeed = 0.22;
const acceleration = 0.008;
const respawnDelay = 8000; // ms até um novo pé de milho reaparecer

const scoreEl = document.getElementById('score');
const harvestedEl = document.getElementById('harvested');
const totalEl = document.getElementById('total');
const speedEl = document.getElementById('speed');
const messageEl = document.getElementById('message');

window.addEventListener('load', init);
window.addEventListener('resize', onResize);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);

function init() {
    const container = document.getElementById('game-container');

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x87ceeb, 35, 120);
    scene.background = new THREE.Color(0x87ceeb);

    camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 26, 56);
    camera.lookAt(0, 2, 0);

    try {
        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setClearColor(0x87ceeb);
        renderer.shadowMap.enabled = true;
        renderer.domElement.style.display = 'block';
        container.appendChild(renderer.domElement);
    } catch (error) {
        messageEl.textContent = 'Erro: WebGL não está disponível no navegador.';
        console.error('WebGL error:', error);
        return;
    }

    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(180, 32, 16),
        new THREE.MeshBasicMaterial({ color: 0x87ceeb, side: THREE.BackSide })
    );
    scene.add(sky);

    const ambient = new THREE.HemisphereLight(0xddeeff, 0x447744, 1.0);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(25, 40, 20);
    sun.castShadow = true;
    sun.shadow.camera.left = -50;
    sun.shadow.camera.right = 50;
    sun.shadow.camera.top = 50;
    sun.shadow.camera.bottom = -50;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(220, 220),
        new THREE.MeshPhongMaterial({ color: 0x5c8728 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const groundGrid = new THREE.GridHelper(220, 22, 0x5c6f42, 0x93c28f);
    groundGrid.position.y = 0.01;
    scene.add(groundGrid);

    const axes = new THREE.AxesHelper(12);
    axes.position.set(0, 0.1, 0);
    scene.add(axes);

    createField();
    createHarvester();
    createFarmBorders();
    createSunflowerDecor();

    updateHud();
    animate();
}

function createField() {
    const stalkGeometry = new THREE.CylinderGeometry(0.16, 0.2, 3.4, 8);
    const cobGeometry = new THREE.CylinderGeometry(0.25, 0.25, 1.4, 12);
    const leafGeometry = new THREE.ConeGeometry(0.6, 1.2, 8);

    const stalkMat = new THREE.MeshPhongMaterial({ color: 0x3e8e3a });
    const cobMat = new THREE.MeshPhongMaterial({ color: 0xe0b12c });
    const leafMat = new THREE.MeshPhongMaterial({ color: 0x4b9a35 });

    const field = new THREE.Group();
    const rows = 6;
    const columns = 9;
    const baseZ = -10;
    const baseX = -18;
    const spacingX = 4;
    const spacingZ = 3.6;

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < columns; col++) {
            const stalk = new THREE.Mesh(stalkGeometry, stalkMat);
            stalk.castShadow = true;
            stalk.receiveShadow = true;
            stalk.position.set(baseX + col * spacingX + (row % 2) * 1.8, 1.7, baseZ - row * spacingZ);

            const cob = new THREE.Mesh(cobGeometry, cobMat);
            cob.rotation.x = Math.PI / 2;
            cob.position.set(0, 1.45, 0.8);
            stalk.add(cob);

            const leaf = new THREE.Mesh(leafGeometry, leafMat);
            leaf.rotation.x = Math.PI;
            leaf.position.set(0, 2.2, 0.1);
            stalk.add(leaf);

            stalk.userData = { harvestable: true };
            harvestables.push(stalk);
            field.add(stalk);
        }
    }

    totalCorn = harvestables.length;
    field.position.y = 0;
    scene.add(field);
}

function createHarvester() {
    harvester = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdf8a1c });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe4cf9b });
    const headerMat = new THREE.MeshStandardMaterial({ color: 0x2e2e2e });

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 2.4), bodyMat);
    body.position.set(0, 0.8, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    harvester.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.8), cabinMat);
    cabin.position.set(-0.7, 1.4, 0);
    cabin.castShadow = true;
    harvester.add(cabin);

    const header = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.5, 1.2), headerMat);
    header.position.set(0, 0.5, 1.55);
    header.castShadow = true;
    harvester.add(header);

    const marker = new THREE.Mesh(
        new THREE.ConeGeometry(0.35, 1.2, 12),
        new THREE.MeshBasicMaterial({ color: 0xff4444 })
    );
    marker.rotation.x = Math.PI;
    marker.position.set(0, 3.1, 0);
    harvester.add(marker);

    const wheelGeometry = new THREE.CylinderGeometry(0.7, 0.7, 0.9, 14);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2d2d2d });
    const wheelPositions = [
        [-1.6, 0.4, 1.2],
        [1.6, 0.4, 1.2],
        [-1.6, 0.4, -1.2],
        [1.6, 0.4, -1.2]
    ];

    wheelPositions.forEach(pos => {
        const wheel = new THREE.Mesh(wheelGeometry, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(pos[0], pos[1], pos[2]);
        wheel.castShadow = true;
        harvester.add(wheel);
    });

    harvester.position.set(0, 0, 22);
    harvester.rotation.y = Math.PI;
    harvester.scale.set(1.6, 1.6, 1.6);
    scene.add(harvester);
}

function createFarmBorders() {
    const borderMat = new THREE.MeshPhongMaterial({ color: 0x8b5a2b });
    const borderGroup = new THREE.Group();

    const fence = new THREE.BoxGeometry(220, 1.4, 1.2);
    const leftFence = new THREE.Mesh(fence, borderMat);
    leftFence.position.set(0, 0.7, -36);
    leftFence.castShadow = true;
    borderGroup.add(leftFence);

    const rightFence = leftFence.clone();
    rightFence.position.set(0, 0.7, 36);
    borderGroup.add(rightFence);

    const sideFence = new THREE.BoxGeometry(1.2, 1.4, 70);
    const frontFence = new THREE.Mesh(sideFence, borderMat);
    frontFence.position.set(-110, 0.7, 0);
    borderGroup.add(frontFence);

    const backFence = frontFence.clone();
    backFence.position.set(110, 0.7, 0);
    borderGroup.add(backFence);

    scene.add(borderGroup);
}

function createSunflowerDecor() {
    const stemGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8);
    const flowerGeo = new THREE.CircleGeometry(0.8, 16);
    const stemMat = new THREE.MeshPhongMaterial({ color: 0x3a7e36 });
    const flowerMat = new THREE.MeshPhongMaterial({ color: 0xf9d834 });
    const centerMat = new THREE.MeshPhongMaterial({ color: 0x5a3d15 });

    for (let i = 0; i < 8; i++) {
        const x = -24 + i * 7;
        const z = 28;
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.position.set(x, 1.2, z);
        stem.castShadow = true;

        const flower = new THREE.Mesh(flowerGeo, flowerMat);
        flower.position.set(0, 2.3, 0);
        flower.rotation.x = -Math.PI / 2;
        stem.add(flower);

        const center = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), centerMat);
        center.position.set(0, 0, 0.02);
        flower.add(center);

        scene.add(stem);
    }
}

function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function onKeyDown(event) {
    switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
            keys.forward = true;
            break;
        case 'ArrowDown':
        case 'KeyS':
            keys.back = true;
            break;
        case 'ArrowLeft':
        case 'KeyA':
            keys.left = true;
            break;
        case 'ArrowRight':
        case 'KeyD':
            keys.right = true;
            break;
    }
}

function onKeyUp(event) {
    switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
            keys.forward = false;
            break;
        case 'ArrowDown':
        case 'KeyS':
            keys.back = false;
            break;
        case 'ArrowLeft':
        case 'KeyA':
            keys.left = false;
            break;
        case 'ArrowRight':
        case 'KeyD':
            keys.right = false;
            break;
    }
}

function updateHud() {
    scoreEl.innerText = score;
    harvestedEl.innerText = harvestedCount;
    totalEl.innerText = totalCorn;
    speedEl.innerText = Math.round(Math.abs(values.velocity) * 250);
}

function animate() {
    requestAnimationFrame(animate);
    updateHarvester();
    checkHarvest();
    renderer.render(scene, camera);
}

function updateHarvester() {
    if (keys.forward) {
        values.velocity += acceleration;
    } else if (keys.back) {
        values.velocity -= acceleration;
    } else {
        values.velocity *= 0.92;
    }

    values.velocity = THREE.MathUtils.clamp(values.velocity, -maxSpeed, maxSpeed);

    if (keys.left) {
        harvester.rotation.y += 0.027;
    }
    if (keys.right) {
        harvester.rotation.y -= 0.027;
    }

    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(harvester.quaternion);
    harvester.position.addScaledVector(direction, values.velocity);

    harvester.position.x = THREE.MathUtils.clamp(harvester.position.x, -90, 90);
    harvester.position.z = THREE.MathUtils.clamp(harvester.position.z, -80, 80);

    const cameraOffset = new THREE.Vector3(0, 12, 24).applyQuaternion(harvester.quaternion);
    const cameraTarget = harvester.position.clone().add(new THREE.Vector3(0, 2, 0));
    camera.position.copy(harvester.position).add(cameraOffset);
    camera.lookAt(cameraTarget);

    updateHud();
}

function checkHarvest() {
    if (harvestedCount >= totalCorn) {
        messageEl.textContent = '🎉 Parabéns! Toda a plantação foi colhida!';
        return;
    }

    let found = false;
    harvestables.forEach(corn => {
        if (corn.userData.harvestable && corn.visible) {
            const distance = corn.position.distanceTo(harvester.position);
            if (distance < 3) {
                // marca como colhido e agenda respawn
                corn.visible = false;
                corn.userData.harvestable = false;
                harvestedCount += 1; // número de pés atualmente colhidos
                score += 10;
                found = true;

                // reaparecer após um tempo sem alterar a pontuação
                setTimeout(() => {
                    corn.visible = true;
                    corn.userData.harvestable = true;
                    harvestedCount = Math.max(0, harvestedCount - 1);
                    updateHud();
                    // mensagem breve quando reaparece
                    messageEl.textContent = '🌱 Novo pé de milho cresceu!';
                }, respawnDelay);
            }
        }
    });

    if (found) {
        messageEl.textContent = 'Colhendo milho... ótimo trabalho!';
        updateHud();
        if (harvestedCount >= totalCorn) {
            messageEl.textContent = '🎉 Parabéns! Toda a plantação foi colhida!';
        }
    }
}

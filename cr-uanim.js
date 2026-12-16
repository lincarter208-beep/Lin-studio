import * as THREE from 'three';

/* ==========================================
   CARTOON ROYALE
   UNIVERSAL ANIMATION ENGINE
   CR-UANIM v1.0
========================================== */

export class CRUniversalAnimator {

  constructor(model, options = {}) {

    this.model = model;
    this.speed = 1;
    this.time = 0;

    this.state = 'idle';
    this.previousState = 'idle';

    this.blend = 1;
    this.blendSpeed = options.blendSpeed || 8;

    this.actionTime = 0;
    this.actionDuration = 0.7;

    this.bones = {};
    this.base = new Map();

    this.currentPose = {};

    this.root = options.root || model;

    this.aliases = {

      Hips: [
        'hips','pelvis','mixamorighips'
      ],

      Spine: [
        'spine','spine1','mixamor igspine',
        'mixamorigspine'
      ],

      Chest: [
        'chest','spine2','upperchest',
        'mixamorigspine2'
      ],

      Neck: [
        'neck','mixamorigneck'
      ],

      Head: [
        'head','mixamorighead'
      ],

      LeftArm: [
        'leftarm','leftupperarm',
        'mixamorigleftarm'
      ],

      RightArm: [
        'rightarm','rightupperarm',
        'mixamorigrightarm'
      ],

      LeftForeArm: [
        'leftforearm','leftlowerarm',
        'mixamorigleftforearm'
      ],

      RightForeArm: [
        'rightforearm','rightlowerarm',
        'mixamorigrightforearm'
      ],

      LeftHand: [
        'lefthand','mixamoriglefthand'
      ],

      RightHand: [
        'righthand','mixamorig righthand',
        'mixamorig righthand','mixamorig righthand'
      ],

      LeftUpLeg: [
        'leftupleg','leftthigh',
        'mixamorigleftupleg'
      ],

      RightUpLeg: [
        'rightupleg','rightthigh',
        'mixamorigrightupleg'
      ],

      LeftLeg: [
        'leftleg','leftcalf',
        'mixamorigleftleg'
      ],

      RightLeg: [
        'rightleg','rightcalf',
        'mixamorigrightleg'
      ],

      LeftFoot: [
        'leftfoot','mixamorigleftfoot'
      ],

      RightFoot: [
        'rightfoot','mixamorigrightfoot'
      ]

    };

    this.findBones();

  }

  normalize(name) {

    return name
      .toLowerCase()
      .replace(/mixamorig/gi,'')
      .replace(/[^a-z0-9]/g,'');

  }

  findBones() {

    const all = [];

    this.model.traverse(obj => {
      if (obj.isBone) all.push(obj);
    });

    for (const canonical in this.aliases) {

      const names = this.aliases[canonical]
        .map(n => this.normalize(n));

      const found = all.find(bone => {
        return names.includes(
          this.normalize(bone.name)
        );
      });

      if (found) {

        this.bones[canonical] = found;

        this.base.set(canonical, {
          quaternion: found.quaternion.clone(),
          position: found.position.clone()
        });

      }

    }

    console.log(
      '[CR-UANIM] Huesos encontrados:',
      Object.keys(this.bones)
    );

    if (!Object.keys(this.bones).length) {
      console.warn(
        '[CR-UANIM] No se encontró un esqueleto humanoide.'
      );
    }

  }

  setState(state) {

    const valid = [
      'idle','walk','run','sprint',
      'jump','fall','land','crouch',
      'aim','shoot','reload','hit',
      'death','victory'
    ];

    if (!valid.includes(state)) return;

    if (state === this.state) return;

    this.previousState = this.state;
    this.state = state;
    this.blend = 0;
    this.actionTime = 0;

  }

  setSpeed(value) {

    this.speed = THREE.MathUtils.clamp(
      value,0,2.5
    );

  }

  /*
    Cada hueso recibe:
    [rotación X, rotación Y, rotación Z]
    Los valores están expresados en radianes.
  */

  createPose(t) {

    const p = {};

    const wave = Math.sin(t);
    const wave2 = Math.sin(t + Math.PI);

    const add = (bone,x=0,y=0,z=0) => {
      p[bone] = [x,y,z];
    };

    // ANIMACIÓN IDLE
    if (this.state === 'idle') {

      add('Spine',
        Math.sin(t*2)*0.025,0,0
      );

      add('Chest',
        Math.sin(t*2)*0.02,0,0
      );

      add('Head',
        Math.sin(t*1.5)*0.025,
        Math.sin(t)*0.04,0
      );

      add('LeftArm',0,0,-0.08);
      add('RightArm',0,0,0.08);

      add('Hips',0,0,0);

    }

    // CAMINAR
    if (this.state === 'walk') {

      const a = t*5*this.speed;

      add('LeftUpLeg',Math.sin(a)*0.45,0,0);
      add('RightUpLeg',Math.sin(a+Math.PI)*0.45,0,0);

      add('LeftLeg',
        Math.max(0,-Math.sin(a))*0.65,0,0
      );

      add('RightLeg',
        Math.max(0,-Math.sin(a+Math.PI))*0.65,0,0
      );

      add('LeftArm',Math.sin(a+Math.PI)*0.35,0,-0.04);
      add('RightArm',Math.sin(a)*0.35,0,0.04);

      add('Spine',0.025,0,0);
      add('Hips',0,0,0);

    }

    // CORRER
    if (this.state === 'run') {

      const a = t*9*this.speed;

      add('LeftUpLeg',Math.sin(a)*0.85,0,0);
      add('RightUpLeg',Math.sin(a+Math.PI)*0.85,0,0);

      add('LeftLeg',
        Math.max(0,-Math.sin(a))*1.0,0,0
      );

      add('RightLeg',
        Math.max(0,-Math.sin(a+Math.PI))*1.0,0,0
      );

      add('LeftArm',Math.sin(a+Math.PI)*0.65,0,-0.15);
      add('RightArm',Math.sin(a)*0.65,0,0.15);

      add('LeftForeArm',-0.45,0,0);
      add('RightForeArm',-0.45,0,0);

      add('Spine',0.12,0,0);

    }

    // SPRINT
    if (this.state === 'sprint') {

      const a = t*12*this.speed;

      add('LeftUpLeg',Math.sin(a)*1.05,0,0);
      add('RightUpLeg',Math.sin(a+Math.PI)*1.05,0,0);

      add('LeftLeg',
        Math.max(0,-Math.sin(a))*1.25,0,0
      );

      add('RightLeg',
        Math.max(0,-Math.sin(a+Math.PI))*1.25,0,0
      );

      add('LeftArm',Math.sin(a+Math.PI)*0.85,0,-0.2);
      add('RightArm',Math.sin(a)*0.85,0,0.2);

      add('Spine',0.22,0,0);
      add('Chest',0.1,0,0);

    }

    // SALTO
    if (this.state === 'jump') {

      const a = Math.min(this.actionTime/0.35,1);

      add('LeftUpLeg',-0.55*a,0,0);
      add('RightUpLeg',-0.55*a,0,0);

      add('LeftLeg',0.7*a,0,0);
      add('RightLeg',0.7*a,0,0);

      add('LeftArm',-1.0*a,0,-0.2);
      add('RightArm',-1.0*a,0,0.2);

      add('Spine',-0.12,0,0);

    }

    // CAÍDA
    if (this.state === 'fall') {

      add('LeftUpLeg',0.35,0,0);
      add('RightUpLeg',0.35,0,0);

      add('LeftArm',-0.8,0,-0.2);
      add('RightArm',-0.8,0,0.2);

      add('Spine',0.18,0,0);

    }

    // ATERRIZAJE
    if (this.state === 'land') {

      const a = Math.max(
        0,1-this.actionTime/0.45
      );

      add('LeftUpLeg',0.65*a,0,0);
      add('RightUpLeg',0.65*a,0,0);

      add('LeftLeg',-0.7*a,0,0);
      add('RightLeg',-0.7*a,0,0);

      add('Spine',0.2*a,0,0);

    }

    // AGACHARSE
    if (this.state === 'crouch') {

      add('LeftUpLeg',0.75,0,0);
      add('RightUpLeg',0.75,0,0);

      add('LeftLeg',-1.2,0,0);
      add('RightLeg',-1.2,0,0);

      add('Spine',0.25,0,0);

      add('LeftArm',-0.2,0,-0.1);
      add('RightArm',-0.2,0,0.1);

    }

    // APUNTAR
    if (this.state === 'aim') {

      add('RightArm',-1.15,0,0.12);
      add('LeftArm',-1.0,0,-0.25);

      add('RightForeArm',-0.25,0,0);
      add('LeftForeArm',-0.25,0,0);

      add('Spine',0.08,0,0);
      add('Head',-0.08,0,0);

    }

    // DISPARAR
    if (this.state === 'shoot') {

      const recoil =
        Math.sin(this.actionTime*35)*
        Math.exp(-this.actionTime*8);

      add('RightArm',-1.15-recoil*0.18,0,0.12);
      add('LeftArm',-1.0,0,-0.25);

      add('RightForeArm',-0.3-recoil*0.12,0,0);

      add('Spine',0.12+recoil*0.04,0,0);

    }

    // RECARGAR
    if (this.state === 'reload') {

      const a = Math.sin(
        Math.min(this.actionTime/1.5,1)*Math.PI
      );

      add('RightArm',-0.9,0,0.35);
      add('LeftArm',-0.7,0,-0.55*a);

      add('LeftForeArm',-0.8*a,0,0);
      add('RightForeArm',-0.45,0,0);

      add('Head',0.15*a,0,0);

    }

    // RECIBIR DAÑO
    if (this.state === 'hit') {

      const a = Math.exp(-this.actionTime*5);

      add('Spine',0.45*a,0,0);
      add('Chest',0.25*a,0,0);

      add('LeftArm',-0.5*a,0,-0.3);
      add('RightArm',-0.5*a,0,0.3);

      add('Head',0.2*a,0,0);

    }

    // MORIR
    if (this.state === 'death') {

      const a = Math.min(this.actionTime/1.2,1);

      add('Spine',0.7*a,0,0);
      add('Chest',0.3*a,0,0);

      add('LeftArm',-1.2*a,0,-0.5);
      add('RightArm',-1.2*a,0,0.5);

      add('LeftUpLeg',0.8*a,0,0);
      add('RightUpLeg',0.8*a,0,0);

    }

    // VICTORIA
    if (this.state === 'victory') {

      const a = Math.sin(t*4)*0.15;

      add('LeftArm',-2.2+a,0,-0.25);
      add('RightArm',-2.2-a,0,0.25);

      add('LeftUpLeg',0.1,0,0);
      add('RightUpLeg',-0.1,0,0);

      add('Chest',-0.15,0,0);
      add('Head',-0.1,0,0);

    }

    return p;

  }

  applyPose(pose,dt) {

    const alpha = 1-Math.exp(-this.blendSpeed*dt);

    for (const name in this.bones) {

      const bone=this.bones[name];
      const base=this.base.get(name);

      const target=pose[name] || [0,0,0];

      if (!this.currentPose[name]) {
        this.currentPose[name]=[0,0,0];
      }

      const current=this.currentPose[name];

      for(let i=0;i<3;i++){
        current[i]=THREE.MathUtils.lerp(
          current[i],target[i],alpha
        );
      }

      const offset=new THREE.Quaternion()
        .setFromEuler(
          new THREE.Euler(
            current[0],
            current[1],
            current[2],
            'XYZ'
          )
        );

      bone.quaternion.copy(base.quaternion);
      bone.quaternion.multiply(offset);

      if(name==='Hips'){

        bone.position.copy(base.position);

        if(this.state==='idle'){
          bone.position.y+=Math.sin(this.time*2)*0.025;
        }

        if(this.state==='walk'){
          bone.position.y+=Math.abs(
            Math.sin(this.time*5*this.speed)
          )*0.045;
        }

        if(this.state==='run'||this.state==='sprint'){
          bone.position.y+=Math.abs(
            Math.sin(this.time*10*this.speed)
          )*0.08;
        }

      }

    }

  }

  update(dt) {

    dt=Math.min(dt,0.05);

    this.time+=dt;
    this.actionTime+=dt;

    const pose=this.createPose(this.time);

    this.applyPose(pose,dt);

    if(this.state==='shoot' && this.actionTime>0.3){
      this.setState('aim');
    }

    if(this.state==='hit' && this.actionTime>0.45){
      this.setState('idle');
    }

    if(this.state==='land' && this.actionTime>0.45){
      this.setState('idle');
    }

  }

  reset() {

    for(const name in this.bones){

      const bone=this.bones[name];
      const base=this.base.get(name);

      bone.quaternion.copy(base.quaternion);
      bone.position.copy(base.position);

    }

    this.currentPose={};
    this.setState('idle');

  }

}

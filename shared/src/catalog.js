/**
 * Los ejercicios que vienen con la app: 741 de fuerza, potencia y saltos, y 35 de cardio. Los datos salen de free-exercise-db (dominio público); los nombres en español son propios.
 * Cada línea: identificador | nombre | músculos principales | secundarios | material | medida (p: peso y repeticiones, r: repeticiones, t: tiempo; y las de cardio: c cinta, f a pie fuera, b bici fuera, e bici estática, l elíptica, m remo, n natación, s patines, o por tiempo; con *, de los más habituales; con **, los básicos).
 * El identificador no se cambia nunca: es lo que guardan los entrenamientos.
 */
export const ROWS = `c-3-4-sit-up|Abdominales tres cuartos|abdominals||nada|r
c-ab-crunch-machine|Máquina de abdominales|abdominals||maquina|p*
c-ab-roller|Rueda abdominal|abdominals|shoulders|otro|r*
c-advanced-kettlebell-windmill|Molino avanzado con kettlebell|abdominals|glutes,hamstrings,shoulders|kettlebell|p
c-air-bike|Bicicleta abdominal|abdominals||nada|t
c-alternate-hammer-curl|Curl martillo alterno|biceps|forearms|mancuernas|p
c-alternate-heel-touchers|Toques de talones alternos|abdominals||nada|r
c-alternate-incline-dumbbell-curl|Curl alterno en banco inclinado|biceps|forearms|mancuernas|p
c-alternate-leg-diagonal-bound|Saltos en diagonal alternos|quadriceps|abductors,adductors,calves,glutes,hamstrings|nada|r
c-alternating-cable-shoulder-press|Press de hombros alterno en polea|shoulders|triceps|polea|p
c-alternating-deltoid-raise|Elevación frontal y lateral alterna|shoulders||mancuernas|p
c-alternating-floor-press|Press en el suelo alterno con kettlebells|chest|abdominals,shoulders,triceps|kettlebell|p
c-alternating-hang-clean|Cargada colgante alterna con kettlebells|hamstrings|biceps,calves,forearms,glutes,lower-back,traps|kettlebell|p
c-alternating-kettlebell-press|Press alterno con kettlebells|shoulders|triceps|kettlebell|p
c-alternating-kettlebell-row|Remo alterno con kettlebells|middle-back|biceps,lats|kettlebell|p
c-alternating-renegade-row|Remo renegado|middle-back|abdominals,biceps,chest,lats,triceps|kettlebell|p
c-anti-gravity-press|Press antigravedad en banco inclinado|shoulders|middle-back,traps,triceps|barra|p
c-arnold-dumbbell-press|Press Arnold|shoulders|triceps|mancuernas|p*
c-around-the-worlds|Círculos con mancuernas tumbado|chest|shoulders|mancuernas|p
c-atlas-stone-trainer|Entrenador de piedra de Atlas|lower-back|biceps,forearms,glutes,hamstrings,quadriceps|otro|p
c-atlas-stones|Piedras de Atlas|lower-back|abdominals,adductors,biceps,calves,forearms,glutes,hamstrings,middle-back,quadriceps,traps|otro|p
c-axle-deadlift|Peso muerto con barra gruesa|lower-back|forearms,glutes,hamstrings,middle-back,quadriceps,traps|otro|p
c-back-flyes-with-bands|Pájaros con goma|shoulders|middle-back,triceps|goma|r
c-backward-drag|Arrastre de trineo hacia atrás|quadriceps|calves,forearms,glutes,hamstrings,lower-back|otro|t
c-backward-medicine-ball-throw|Lanzamiento hacia atrás con balón medicinal|shoulders||balon|p
c-balance-board|Tabla de equilibrio|calves|hamstrings,quadriceps|otro|t
c-ball-leg-curl|Curl femoral con fitball|hamstrings|calves,glutes|fitball|r
c-band-assisted-pull-up|Dominadas asistidas con goma|lats|abdominals,forearms,middle-back|otro|r
c-band-good-morning|Buenos días con goma|hamstrings|glutes,lower-back|goma|r
c-band-good-morning-pull-through|Buenos días con goma entre las piernas|hamstrings|glutes,lower-back|goma|r
c-band-hip-adductions|Aducción de cadera con goma|adductors||goma|r
c-band-pull-apart|Separación de goma al pecho|shoulders|middle-back,traps|goma|r
c-band-skull-crusher|Press francés con goma|triceps||goma|r
c-barbell-ab-rollout|Rueda abdominal con barra, de pie|abdominals|lower-back,shoulders|barra|r
c-barbell-ab-rollout-on-knees|Rueda abdominal con barra, de rodillas|abdominals|lower-back,shoulders|barra|r
c-barbell-bench-press-medium-grip|Press de banca con barra|chest|shoulders,triceps|barra|p**
c-barbell-curl|Curl con barra|biceps|forearms|barra|p**
c-barbell-curls-lying-against-an-incline|Curl con barra apoyado en banco inclinado|biceps||barra|p
c-barbell-deadlift|Peso muerto con barra|glutes,hamstrings,quadriceps|calves,forearms,lats,lower-back,middle-back,traps|barra|p**
c-barbell-full-squat|Sentadilla profunda con barra|quadriceps|calves,glutes,hamstrings,lower-back|barra|p
c-barbell-glute-bridge|Puente de glúteos con barra|glutes|calves,hamstrings|barra|p
c-barbell-guillotine-bench-press|Press guillotina con barra|chest|shoulders,triceps|barra|p
c-barbell-hack-squat|Sentadilla hack con barra|quadriceps|calves,forearms,hamstrings|barra|p
c-barbell-hip-thrust|Hip thrust con barra|glutes|calves,hamstrings|barra|p**
c-barbell-incline-bench-press-medium-grip|Press inclinado con barra|chest|shoulders,triceps|barra|p*
c-barbell-incline-shoulder-raise|Elevación de hombros en banco inclinado con barra|shoulders|chest|barra|p
c-barbell-lunge|Zancada con barra|quadriceps|calves,glutes,hamstrings|barra|p
c-barbell-rear-delt-row|Remo con barra para deltoides posterior|shoulders|biceps,lats,middle-back|barra|p
c-barbell-rollout-from-bench|Rueda abdominal con barra desde banco|abdominals|glutes,hamstrings,lats,shoulders|barra|r
c-barbell-seated-calf-raise|Gemelos sentado con barra|calves||barra|p
c-barbell-shoulder-press|Press de hombros con barra sentado|shoulders|chest,triceps|barra|p
c-barbell-shrug|Encogimientos con barra|traps||barra|p*
c-barbell-shrug-behind-the-back|Encogimientos con barra por detrás|traps|forearms,middle-back|barra|p
c-barbell-side-bend|Inclinación lateral con barra|abdominals|lower-back|barra|p
c-barbell-side-split-squat|Sentadilla dividida lateral con barra|quadriceps|calves,hamstrings,lower-back|barra|p
c-barbell-squat|Sentadilla con barra|quadriceps|calves,glutes,hamstrings,lower-back|barra|p**
c-barbell-squat-to-a-bench|Sentadilla al banco con barra|quadriceps|calves,glutes,hamstrings,lower-back|barra|p
c-barbell-step-ups|Subida al cajón con barra|quadriceps|calves,glutes,hamstrings|barra|p
c-barbell-walking-lunge|Zancadas caminando con barra|quadriceps|calves,glutes,hamstrings|barra|p
c-battling-ropes|Cuerdas de batalla|shoulders|chest,forearms|otro|t
c-bear-crawl-sled-drags|Arrastre de trineo a cuatro patas|quadriceps|calves,glutes,hamstrings|otro|t
c-bench-dips|Fondos en banco|triceps|chest,shoulders|nada|r*
c-bench-jump|Salto al banco|quadriceps|calves,glutes,hamstrings|nada|r
c-bench-press-powerlifting|Press de banca de powerlifting|triceps|chest,forearms,lats,shoulders|barra|p
c-bench-press-with-bands|Press de banca con gomas|chest|shoulders,triceps|goma|r
c-bench-press-with-chains|Press de banca con cadenas|triceps|chest,lats,shoulders|barra|p
c-bench-sprint|Subidas rápidas al banco|quadriceps|calves,glutes,hamstrings|otro|r
c-bent-arm-barbell-pullover|Pullover con barra, codos doblados|lats|chest,shoulders,triceps|barra|p
c-bent-arm-dumbbell-pullover|Pullover con mancuerna, codos doblados|chest|lats,shoulders,triceps|mancuernas|p
c-bent-knee-hip-raise|Elevación de cadera con rodillas dobladas|abdominals||nada|r
c-bent-over-barbell-row|Remo con barra|middle-back|biceps,lats,shoulders|barra|p**
c-bent-over-dumbbell-rear-delt-raise-with-head-on-bench|Pájaros con la cabeza apoyada en banco|shoulders||mancuernas|p
c-bent-over-low-pulley-side-lateral|Pájaro en polea baja a una mano|shoulders|lower-back,middle-back,traps|polea|p
c-bent-over-one-arm-long-bar-row|Remo landmine a una mano|middle-back|biceps,lats,lower-back,traps|barra|p
c-bent-over-two-arm-long-bar-row|Remo landmine a dos manos|middle-back|biceps,lats|barra|p
c-bent-over-two-dumbbell-row|Remo con dos mancuernas|middle-back|biceps,lats,shoulders|mancuernas|p
c-bent-over-two-dumbbell-row-with-palms-in|Remo con dos mancuernas, agarre neutro|middle-back|biceps,lats|mancuernas|p
c-bent-press|Bent press con kettlebell|abdominals|glutes,hamstrings,lower-back,quadriceps,shoulders,triceps|kettlebell|p
c-board-press|Press de banca con tablas|triceps|chest,forearms,lats,shoulders|barra|p
c-body-tricep-press|Flexiones de tríceps en barra|triceps||nada|r
c-body-up|Flexión de antebrazos a manos|triceps|abdominals,forearms|nada|r
c-bodyweight-flyes|Aperturas en el suelo con barras rodantes|chest|abdominals,shoulders,triceps|barra-z|r
c-bodyweight-mid-row|Remo invertido entre barras|middle-back|biceps,lats|otro|r
c-bodyweight-squat|Sentadilla sin peso|quadriceps|glutes,hamstrings|nada|r*
c-bodyweight-walking-lunge|Zancadas caminando|quadriceps|calves,glutes,hamstrings|nada|r
c-bosu-ball-cable-crunch-with-side-bends|Crunch en polea sobre bosu con inclinación lateral|abdominals||polea|p
c-bottoms-up|Elevación de piernas y cadera tumbado|abdominals||nada|r
c-bottoms-up-clean-from-the-hang-position|Cargada con kettlebell boca abajo|forearms|biceps,shoulders|kettlebell|p
c-box-jump-multiple-response|Saltos al cajón seguidos|hamstrings|abductors,adductors,calves,glutes,quadriceps|otro|r
c-box-skip|Skipping sobre cajón|hamstrings|abductors,adductors,calves,glutes,quadriceps|otro|t
c-box-squat|Sentadilla al cajón|quadriceps|adductors,calves,glutes,hamstrings,lower-back|barra|p
c-box-squat-with-bands|Sentadilla al cajón con gomas|quadriceps|abductors,adductors,calves,glutes,hamstrings,lower-back|barra|p
c-box-squat-with-chains|Sentadilla al cajón con cadenas|quadriceps|abductors,adductors,calves,glutes,hamstrings,lower-back|barra|p
c-bradford-rocky-presses|Press Bradford sentado|shoulders|triceps|barra|p
c-butt-lift-bridge|Puente de glúteos|glutes|hamstrings|nada|r*
c-butt-ups|Elevación de cadera en plancha|abdominals||nada|r
c-butterfly|Contractora de pecho|chest||maquina|p*
c-cable-chest-press|Press de pecho en polea sentado|chest|shoulders,triceps|polea|p
c-cable-crossover|Cruce de poleas|chest|shoulders|polea|p*
c-cable-crunch|Crunch en polea alta|abdominals||polea|p*
c-cable-deadlifts|Peso muerto en polea|quadriceps|forearms,glutes,hamstrings,lower-back|polea|p
c-cable-hammer-curls-rope-attachment|Curl martillo en polea con cuerda|biceps||polea|p
c-cable-hip-adduction|Aducción de cadera en polea|adductors||polea|p
c-cable-incline-pushdown|Pullover en polea en banco inclinado|lats||polea|p
c-cable-incline-triceps-extension|Extensión de tríceps en polea en banco inclinado|triceps||polea|p
c-cable-internal-rotation|Rotación interna en polea|shoulders||polea|p
c-cable-iron-cross|Cristo en poleas|chest||polea|p
c-cable-judo-flip|Volteo de judo en polea|abdominals||polea|p
c-cable-lying-triceps-extension|Extensión de tríceps en polea tumbado|triceps||polea|p
c-cable-one-arm-tricep-extension|Extensión de tríceps en polea a una mano|triceps||polea|p
c-cable-preacher-curl|Curl en banco Scott en polea|biceps|forearms|polea|p
c-cable-rear-delt-fly|Pájaros en polea alta|shoulders||polea|p
c-cable-reverse-crunch|Crunch inverso en polea|abdominals||polea|p
c-cable-rope-overhead-triceps-extension|Extensión de tríceps con cuerda sobre la cabeza, polea alta|triceps||polea|p
c-cable-rope-rear-delt-rows|Remo en polea con cuerda para deltoides posterior|shoulders|biceps,middle-back|polea|p
c-cable-russian-twists|Giro ruso en polea|abdominals||polea|p
c-cable-seated-crunch|Crunch sentado en polea|abdominals||polea|p
c-cable-seated-lateral-raise|Elevación lateral sentado en polea|shoulders|middle-back,traps|polea|p
c-cable-shoulder-press|Press de hombros en polea|shoulders|triceps|polea|p
c-cable-shrugs|Encogimientos en polea|traps||polea|p
c-cable-wrist-curl|Curl de muñeca en polea|forearms||polea|p
c-calf-machine-shoulder-shrug|Encogimientos en máquina de gemelos|traps||maquina|p
c-calf-press|Press de gemelos en máquina|calves||maquina|p
c-calf-press-on-the-leg-press-machine|Gemelos en prensa|calves||maquina|p*
c-calf-raise-on-a-dumbbell|Gemelos sobre mancuerna|calves||mancuernas|r
c-calf-raises-with-bands|Gemelos con goma|calves||goma|r
c-car-deadlift|Peso muerto de coche|quadriceps|forearms,glutes,hamstrings,lower-back,traps|otro|p
c-car-drivers|Volante con disco|shoulders|forearms|barra|p
c-carioca-quick-step|Carioca rápida|adductors|abdominals,abductors,calves,glutes,hamstrings,quadriceps|nada|t
c-catch-and-overhead-throw|Recepción y lanzamiento sobre la cabeza|lats|abdominals,chest,shoulders|balon|p
c-chain-handle-extension|Extensión de tríceps con cadena|triceps||otro|p
c-chain-press|Press con cadenas|chest|shoulders,triceps|otro|p
c-chair-squat|Sentadilla silla en multipower|quadriceps|calves,glutes,hamstrings|maquina|p
c-chest-push-from-3-point-stance|Lanzamiento de pecho desde tres apoyos|chest|abdominals,shoulders,triceps|balon|p
c-chest-push-multiple-response|Lanzamientos de pecho seguidos con balón medicinal|chest|abdominals,shoulders,triceps|balon|p
c-chest-push-single-response|Lanzamiento de pecho con balón medicinal|chest|abdominals,shoulders,triceps|balon|p
c-chest-push-with-run-release|Lanzamiento de pecho con carrera|chest|abdominals,shoulders,triceps|balon|p
c-chin-up|Dominadas supinas|lats|biceps,forearms,middle-back|nada|r*
c-circus-bell|Press con mancuerna de circo|shoulders|forearms,glutes,hamstrings,lower-back,traps,triceps|otro|p
c-clean|Cargada con barra|hamstrings|calves,forearms,glutes,lower-back,quadriceps,shoulders,traps|barra|p
c-clean-and-jerk|Dos tiempos|shoulders|abdominals,glutes,hamstrings,lower-back,quadriceps,traps,triceps|barra|p
c-clean-and-press|Cargada y press|shoulders|abdominals,calves,glutes,hamstrings,lower-back,middle-back,quadriceps,traps,triceps|barra|p
c-clean-deadlift|Peso muerto de cargada|hamstrings|forearms,glutes,lower-back,middle-back,quadriceps,traps|barra|p
c-clean-from-blocks|Cargada desde bloques|quadriceps|calves,glutes,hamstrings,shoulders,traps|barra|p
c-clean-pull|Tirón de cargada|quadriceps|forearms,glutes,hamstrings,lower-back,traps|barra|p
c-clean-shrug|Encogimientos de cargada|traps|forearms,shoulders|barra|p
c-clock-push-up|Flexiones en reloj|chest|shoulders,triceps|nada|r
c-close-grip-barbell-bench-press|Press de banca, agarre cerrado|triceps|chest,shoulders|barra|p*
c-close-grip-dumbbell-press|Press cerrado con mancuerna|triceps|chest,shoulders|mancuernas|p
c-close-grip-ez-bar-curl|Curl con barra Z, agarre cerrado|biceps|forearms|barra|p
c-close-grip-ez-bar-curl-with-band|Curl con barra Z y goma, agarre cerrado|biceps|forearms|barra-z|p
c-close-grip-ez-bar-press|Press cerrado con barra Z|triceps|chest,shoulders|barra-z|p
c-close-grip-front-lat-pulldown|Jalón al pecho, agarre cerrado|lats|biceps,middle-back,shoulders|polea|p*
c-close-grip-push-up-off-of-a-dumbbell|Flexiones cerradas sobre mancuerna|triceps|abdominals,chest,shoulders|nada|r
c-close-grip-standing-barbell-curl|Curl con barra, agarre cerrado|biceps|forearms|barra|p
c-cocoons|Abdominales en V recogida|abdominals||nada|r
c-conans-wheel|Rueda de Conan|quadriceps|abdominals,biceps,calves,forearms,lower-back,shoulders,traps|otro|t
c-concentration-curls|Curl concentrado con mancuerna|biceps|forearms|mancuernas|p*
c-cross-body-crunch|Crunch cruzado|abdominals||nada|r
c-cross-body-hammer-curl|Curl martillo cruzado|biceps|forearms|mancuernas|p
c-cross-over-with-bands|Cruce de pecho con gomas|chest|biceps,shoulders|goma|r
c-crucifix|Cruz de hierro aguantada|shoulders|forearms|otro|t
c-crunch-hands-overhead|Crunch con brazos extendidos|abdominals||nada|r
c-crunch-legs-on-exercise-ball|Crunch con piernas sobre fitball|abdominals||fitball|r
c-crunches|Crunch abdominal|abdominals||nada|r**
c-cuban-press|Press cubano|shoulders|traps|mancuernas|p
c-dead-bug|Bicho muerto|abdominals||nada|r
c-deadlift-with-bands|Peso muerto con gomas|lower-back|forearms,glutes,hamstrings,middle-back,quadriceps,traps|barra|p
c-deadlift-with-chains|Peso muerto con cadenas|lower-back|forearms,glutes,hamstrings,middle-back,quadriceps,traps|barra|p
c-decline-barbell-bench-press|Press declinado con barra|chest|shoulders,triceps|barra|p*
c-decline-close-grip-bench-to-skull-crusher|Press cerrado declinado y press francés|triceps|chest,shoulders|barra|p
c-decline-crunch|Crunch en banco declinado|abdominals||nada|r
c-decline-dumbbell-bench-press|Press declinado con mancuernas|chest|shoulders,triceps|mancuernas|p
c-decline-dumbbell-flyes|Aperturas declinadas con mancuernas|chest||mancuernas|p
c-decline-dumbbell-triceps-extension|Press francés declinado con mancuernas|triceps||mancuernas|p
c-decline-ez-bar-triceps-extension|Press francés declinado con barra Z|triceps||barra|p
c-decline-oblique-crunch|Crunch oblicuo en banco declinado|abdominals||nada|r
c-decline-push-up|Flexiones declinadas|chest|shoulders,triceps|nada|r
c-decline-reverse-crunch|Crunch inverso en banco declinado|abdominals||nada|r
c-decline-smith-press|Press declinado en multipower con agarre medio|chest|shoulders,triceps|maquina|p
c-deficit-deadlift|Peso muerto con déficit|lower-back|forearms,glutes,hamstrings,middle-back,quadriceps,traps|barra|p
c-depth-jump-leap|Salto en profundidad y al cajón|quadriceps|abductors,adductors,calves,glutes,hamstrings|otro|r
c-dip-machine|Fondos en máquina|triceps|chest,shoulders|maquina|p
c-dips-chest-version|Fondos para pecho|chest|shoulders,triceps|otro|r*
c-dips-triceps-version|Fondos para tríceps|triceps|chest,shoulders|nada|r
c-donkey-calf-raises|Gemelos burro|calves||otro|r
c-double-kettlebell-alternating-hang-clean|Cargada colgante alterna con dos kettlebells|hamstrings|biceps,calves,forearms,glutes,lower-back,quadriceps,traps|kettlebell|p
c-double-kettlebell-jerk|Jerk con dos kettlebells|shoulders|calves,quadriceps,triceps|kettlebell|p
c-double-kettlebell-push-press|Push press con dos kettlebells|shoulders|calves,quadriceps,triceps|kettlebell|p
c-double-kettlebell-snatch|Arrancada con dos kettlebells|shoulders|glutes,hamstrings,quadriceps|kettlebell|p
c-double-kettlebell-windmill|Molino con dos kettlebells|abdominals|glutes,hamstrings,shoulders,triceps|kettlebell|p
c-double-leg-butt-kick|Salto con talones al glúteo|quadriceps|abductors,adductors,calves,glutes,hamstrings|nada|r
c-downward-facing-balance|Equilibrio boca abajo sobre fitball|glutes|abdominals,hamstrings|fitball|t
c-drag-curl|Curl arrastrado con barra|biceps|forearms|barra|p
c-drop-push|Flexiones con caída desde cajones|chest|shoulders,triceps|otro|r
c-dumbbell-alternate-bicep-curl|Curl alterno con mancuernas|biceps|forearms|mancuernas|p
c-dumbbell-bench-press|Press de banca con mancuernas|chest|shoulders,triceps|mancuernas|p*
c-dumbbell-bench-press-with-neutral-grip|Press de banca con mancuernas, agarre neutro|chest|shoulders,triceps|mancuernas|p
c-dumbbell-bicep-curl|Curl con mancuernas|biceps|forearms|mancuernas|p**
c-dumbbell-clean|Cargada con mancuernas|hamstrings|calves,forearms,glutes,lower-back,quadriceps,shoulders,traps|mancuernas|p
c-dumbbell-floor-press|Press en el suelo con mancuernas|triceps|chest,shoulders|mancuernas|p
c-dumbbell-flyes|Aperturas con mancuernas|chest||mancuernas|p*
c-dumbbell-incline-row|Remo en banco inclinado con mancuernas|middle-back|biceps,forearms,lats,shoulders|mancuernas|p
c-dumbbell-incline-shoulder-raise|Elevación de hombros en banco inclinado con mancuernas|shoulders|triceps|mancuernas|p
c-dumbbell-lunges|Zancadas con mancuernas|quadriceps|calves,glutes,hamstrings|mancuernas|p*
c-dumbbell-lying-one-arm-rear-lateral-raise|Pájaro tumbado a una mano|shoulders|middle-back|mancuernas|p
c-dumbbell-lying-pronation|Pronación tumbado con mancuerna|forearms||mancuernas|p
c-dumbbell-lying-rear-lateral-raise|Pájaros tumbado con mancuernas|shoulders||mancuernas|p
c-dumbbell-lying-supination|Supinación tumbado con mancuerna|forearms||mancuernas|p
c-dumbbell-one-arm-shoulder-press|Press de hombros a una mano|shoulders|triceps|mancuernas|p
c-dumbbell-one-arm-triceps-extension|Extensión de tríceps sobre la cabeza a una mano|triceps||mancuernas|p
c-dumbbell-one-arm-upright-row|Remo al mentón a una mano|shoulders|biceps,traps|mancuernas|p
c-dumbbell-prone-incline-curl|Curl araña con mancuernas|biceps||mancuernas|p
c-dumbbell-raise|Remo al mentón corto con mancuernas|shoulders|biceps|mancuernas|p
c-dumbbell-rear-lunge|Zancada atrás con mancuernas|quadriceps|calves,glutes,hamstrings|mancuernas|p
c-dumbbell-scaption|Elevación en Y con mancuernas|shoulders|traps|mancuernas|p
c-dumbbell-seated-box-jump|Salto al cajón desde sentado con mancuernas|quadriceps|calves,glutes,hamstrings|mancuernas|p
c-dumbbell-seated-one-leg-calf-raise|Gemelos sentado a una pierna con mancuerna|calves||mancuernas|p
c-dumbbell-shoulder-press|Press de hombros con mancuernas|shoulders|triceps|mancuernas|p
c-dumbbell-shrug|Encogimientos con mancuernas|traps||mancuernas|p*
c-dumbbell-side-bend|Inclinación lateral con mancuerna|abdominals||mancuernas|p
c-dumbbell-squat|Sentadilla con mancuernas|quadriceps|calves,glutes,hamstrings,lower-back|mancuernas|p
c-dumbbell-squat-to-a-bench|Sentadilla al banco con mancuernas|quadriceps|calves,glutes,hamstrings,lower-back|mancuernas|p
c-dumbbell-step-ups|Subida al cajón con mancuernas|quadriceps|calves,glutes,hamstrings|mancuernas|p*
c-dumbbell-tricep-extension-pronated-grip|Press francés con mancuernas, agarre prono|triceps||mancuernas|p
c-elbow-to-knee|Codo a rodilla|abdominals||nada|r
c-elevated-back-lunge|Zancada atrás desde escalón con barra|quadriceps|glutes,hamstrings|barra|p
c-elevated-cable-rows|Remo en polea sentado en alto|lats|middle-back,traps|polea|p
c-exercise-ball-crunch|Crunch sobre fitball|abdominals||fitball|r
c-exercise-ball-pull-in|Encogimiento de piernas con fitball|abdominals||fitball|r
c-extended-range-one-arm-kettlebell-floor-press|Press en el suelo con kettlebell, recorrido largo|chest|shoulders,triceps|kettlebell|p
c-external-rotation|Rotación externa con mancuerna|shoulders||mancuernas|p
c-external-rotation-with-band|Rotación externa con goma|shoulders||goma|r
c-external-rotation-with-cable|Rotación externa en polea|shoulders||polea|p
c-ez-bar-curl|Curl con barra Z|biceps||barra-z|p*
c-ez-bar-skullcrusher|Press francés con barra Z|triceps|forearms|barra-z|p*
c-face-pull|Face pull|shoulders|middle-back|polea|p*
c-farmers-walk|Paseo del granjero|forearms|abdominals,glutes,hamstrings,lower-back,quadriceps,traps|otro|t*
c-fast-skipping|Skipping rápido|quadriceps|abductors,adductors,calves,glutes,hamstrings|nada|t
c-finger-curls|Curl de dedos con barra|forearms||barra|p
c-flat-bench-cable-flyes|Aperturas en polea en banco plano|chest||polea|p
c-flat-bench-leg-pull-in|Encogimiento de piernas tumbado en banco|abdominals||nada|r
c-flat-bench-lying-leg-raise|Elevación de piernas tumbado en banco|abdominals||nada|r
c-flexor-incline-dumbbell-curls|Curl en banco inclinado, palmas hacia fuera|biceps||mancuernas|p
c-floor-glute-ham-raise|Curl femoral nórdico en el suelo|hamstrings|calves,glutes|nada|r
c-floor-press|Press en el suelo con barra|triceps|chest,shoulders|barra|p
c-floor-press-with-chains|Press en el suelo con cadenas|triceps|chest,shoulders|barra|p
c-flutter-kicks|Patada de aleteo|glutes|hamstrings|nada|t
c-forward-drag-with-press|Arrastre de trineo con press|chest|calves,glutes,hamstrings,quadriceps,shoulders,triceps|otro|t
c-frankenstein-squat|Sentadilla Frankenstein|quadriceps|abdominals,calves,glutes,hamstrings|barra|p
c-freehand-jump-squat|Sentadilla con salto|quadriceps|calves,glutes,hamstrings|nada|r
c-frog-hops|Saltos de rana|quadriceps|calves,glutes,hamstrings|nada|r
c-frog-sit-ups|Abdominales de rana|abdominals||nada|r
c-front-barbell-squat|Sentadilla frontal|quadriceps|calves,glutes,hamstrings|barra|p*
c-front-barbell-squat-to-a-bench|Sentadilla frontal al banco|quadriceps|calves,glutes,hamstrings|barra|p
c-front-box-jump|Salto frontal al cajón|hamstrings|abductors,adductors,calves,glutes,quadriceps|otro|r
c-front-cable-raise|Elevación frontal en polea|shoulders||polea|p
c-front-cone-hops-or-hurdle-hops|Saltos frontales sobre conos|quadriceps|abductors,adductors,calves,glutes,hamstrings|otro|r
c-front-dumbbell-raise|Elevación frontal con mancuernas|shoulders||mancuernas|p*
c-front-incline-dumbbell-raise|Elevación frontal en banco inclinado|shoulders||mancuernas|p
c-front-plate-raise|Elevación frontal con disco|shoulders||otro|p
c-front-raise-and-pullover|Elevación frontal y pullover con barra|chest|lats,shoulders,triceps|barra|p
c-front-squat-clean-grip|Sentadilla frontal, agarre de cargada|quadriceps|abdominals,glutes,hamstrings|barra|p
c-front-squats-with-two-kettlebells|Sentadilla frontal con dos kettlebells|quadriceps|calves,glutes|kettlebell|p
c-front-two-dumbbell-raise|Elevación frontal con dos mancuernas a la vez|shoulders||mancuernas|p
c-full-range-of-motion-lat-pulldown|Jalón al pecho, recorrido completo|lats|biceps,middle-back,shoulders|polea|p
c-gironda-sternum-chins|Dominadas Gironda al esternón|lats|biceps,middle-back|otro|r
c-glute-ham-raise|Elevación glúteo-femoral en máquina|hamstrings|calves,glutes|maquina|r
c-glute-kickback|Patada de glúteo|glutes|hamstrings|nada|r
c-goblet-squat|Sentadilla goblet|quadriceps|calves,glutes,hamstrings,shoulders|kettlebell|p*
c-good-morning|Buenos días con barra|hamstrings|abdominals,glutes,lower-back|barra|p*
c-good-morning-off-pins|Buenos días desde soportes|hamstrings|abdominals,glutes,lower-back|barra|p
c-gorilla-chin-crunch|Dominada con crunch|abdominals|biceps,lats|nada|r
c-hack-squat|Sentadilla hack en máquina|quadriceps|calves,glutes,hamstrings|maquina|p*
c-hammer-curls|Curl martillo con mancuernas|biceps||mancuernas|p*
c-hammer-grip-incline-db-bench-press|Press inclinado con mancuernas, agarre martillo|chest|shoulders,triceps|mancuernas|p
c-handstand-push-ups|Flexiones haciendo el pino|shoulders|triceps|nada|r
c-hang-clean|Cargada colgante|quadriceps|calves,forearms,glutes,hamstrings,lower-back,shoulders,traps|barra|p
c-hang-clean-below-the-knees|Cargada colgante bajo la rodilla|quadriceps|calves,forearms,glutes,hamstrings,lower-back,shoulders,traps|barra|p
c-hang-snatch|Arrancada colgante|hamstrings|abdominals,calves,forearms,glutes,lower-back,quadriceps,shoulders,traps|barra|p
c-hang-snatch-below-knees|Arrancada colgante bajo la rodilla|hamstrings|abdominals,calves,forearms,glutes,lower-back,quadriceps,shoulders,traps|barra|p
c-hanging-bar-good-morning|Buenos días con barra suspendida|hamstrings|abdominals,glutes,lower-back|barra|p
c-hanging-leg-raise|Elevación de piernas colgado|abdominals||nada|r*
c-hanging-pike|Elevación de piernas colgado hasta la barra|abdominals||nada|r
c-heaving-snatch-balance|Balance de arrancada con impulso|quadriceps|abdominals,forearms,glutes,hamstrings,shoulders,triceps|barra|p
c-heavy-bag-thrust|Empuje al saco pesado|chest|abdominals,shoulders,triceps|otro|r
c-high-cable-curls|Curl en cruz en polea alta|biceps||polea|p
c-hip-extension-with-bands|Extensión de cadera con goma|glutes|hamstrings|goma|r
c-hip-flexion-with-band|Flexión de cadera con goma|quadriceps||goma|r
c-hip-lift-with-band|Puente de glúteos con goma|glutes|calves,hamstrings|goma|r
c-hurdle-hops|Saltos de vallas|hamstrings|abductors,adductors,calves,glutes|otro|r
c-hyperextensions-back-extensions|Hiperextensiones|lower-back|glutes,hamstrings|otro|r*
c-hyperextensions-with-no-hyperextension-bench|Hiperextensiones sin banco|lower-back|glutes,hamstrings|nada|r
c-incline-barbell-triceps-extension|Press francés inclinado con barra|triceps|forearms|barra|p
c-incline-bench-pull|Remo tumbado en banco inclinado con barra|middle-back|lats,shoulders|barra|p
c-incline-cable-chest-press|Press inclinado en polea|chest|shoulders,triceps|polea|p
c-incline-cable-flye|Aperturas inclinadas en polea|chest|shoulders|polea|p
c-incline-dumbbell-bench-with-palms-facing-in|Press inclinado con mancuernas, agarre neutro|chest|shoulders,triceps|mancuernas|p
c-incline-dumbbell-curl|Curl en banco inclinado|biceps||mancuernas|p*
c-incline-dumbbell-flyes|Aperturas inclinadas con mancuernas|chest|shoulders|mancuernas|p
c-incline-dumbbell-flyes-with-a-twist|Aperturas inclinadas con giro|chest|shoulders|mancuernas|p
c-incline-dumbbell-press|Press inclinado con mancuernas|chest|shoulders,triceps|mancuernas|p*
c-incline-hammer-curls|Curl martillo en banco inclinado|biceps||mancuernas|p
c-incline-inner-biceps-curl|Curl interno en banco inclinado|biceps||mancuernas|p
c-incline-push-up|Flexiones inclinadas|chest|shoulders,triceps|nada|r
c-incline-push-up-close-grip|Flexiones inclinadas, manos juntas|triceps|chest,shoulders|nada|r
c-incline-push-up-depth-jump|Flexiones inclinadas con caída y salto|chest|shoulders,triceps|otro|r
c-incline-push-up-medium|Flexiones inclinadas en barra|chest|abdominals,shoulders,triceps|nada|r
c-incline-push-up-reverse-grip|Flexiones inclinadas, agarre inverso|chest|abdominals,shoulders,triceps|nada|r
c-incline-push-up-wide|Flexiones inclinadas, manos separadas|chest|abdominals,shoulders,triceps|nada|r
c-internal-rotation-with-band|Rotación interna con goma|shoulders||goma|r
c-inverted-row|Remo invertido|middle-back|lats|otro|r*
c-inverted-row-with-straps|Remo invertido con cintas|middle-back|biceps,lats|otro|r
c-iron-cross|Cristo con mancuernas|shoulders|chest,glutes,hamstrings,lower-back,quadriceps,traps|mancuernas|p
c-isometric-chest-squeezes|Contracción isométrica de pecho|chest|shoulders,triceps|nada|t
c-isometric-neck-exercise-front-and-back|Isométrico de cuello, delante y detrás|neck||nada|t
c-isometric-neck-exercise-sides|Isométrico de cuello, a los lados|neck||nada|t
c-isometric-wipers|Flexiones de lado a lado|chest|abdominals,shoulders,triceps|nada|r
c-jackknife-sit-up|Abdominales navaja|abdominals||nada|r
c-janda-sit-up|Abdominales Janda|abdominals||nada|r
c-jefferson-squats|Sentadilla Jefferson|quadriceps|calves,glutes,hamstrings,lower-back,traps|barra|p
c-jerk-balance|Balance de jerk|shoulders|glutes,hamstrings,quadriceps,triceps|barra|p
c-jerk-dip-squat|Impulso de jerk|quadriceps|abdominals,calves|barra|p
c-jm-press|Press JM|triceps|chest,shoulders|barra|p
c-keg-load|Carga de barril|lower-back|abdominals,biceps,calves,forearms,glutes,hamstrings,middle-back,quadriceps,shoulders,traps|otro|p
c-kettlebell-arnold-press|Press Arnold con kettlebell|shoulders|triceps|kettlebell|p
c-kettlebell-dead-clean|Cargada desde el suelo con kettlebell|hamstrings|calves,glutes,lower-back,quadriceps,traps|kettlebell|p
c-kettlebell-figure-8|Ocho entre las piernas con kettlebell|abdominals|hamstrings,shoulders|kettlebell|p
c-kettlebell-halo|Halo con kettlebell|shoulders|traps,middle-back,abdominals,triceps|kettlebell|p
c-kettlebell-halo-with-overhead-extension|Halo con kettlebell y extensión|shoulders,triceps|traps,middle-back,abdominals|kettlebell|p
c-kettlebell-hang-clean|Cargada colgante con kettlebell|hamstrings|calves,glutes,lower-back,shoulders,traps|kettlebell|p
c-kettlebell-one-legged-deadlift|Peso muerto a una pierna con kettlebell|hamstrings|glutes,lower-back|kettlebell|p
c-kettlebell-overhead-triceps-extension|Extensión de tríceps sobre la cabeza con kettlebell|triceps|shoulders,abdominals|kettlebell|p
c-kettlebell-pass-between-the-legs|Pase entre las piernas con kettlebell|abdominals|glutes,hamstrings,shoulders|kettlebell|p
c-kettlebell-pirate-ships|Barco pirata con kettlebell|shoulders|abdominals|kettlebell|p
c-kettlebell-pistol-squat|Sentadilla pistol con kettlebell|quadriceps|calves,glutes,hamstrings,shoulders|kettlebell|p
c-kettlebell-seated-press|Press sentado con kettlebells|shoulders|triceps|kettlebell|p
c-kettlebell-seesaw-press|Press en balancín con kettlebells|shoulders|triceps|kettlebell|p
c-kettlebell-sumo-high-pull|Remo al mentón sumo con kettlebell|traps|adductors,glutes,hamstrings,quadriceps,shoulders|kettlebell|p
c-kettlebell-thruster|Thruster con kettlebells|shoulders|quadriceps,triceps|kettlebell|p
c-kettlebell-turkish-get-up-lunge-style|Levantamiento turco en zancada|shoulders|abdominals,hamstrings,quadriceps,triceps|kettlebell|p
c-kettlebell-turkish-get-up-squat-style|Levantamiento turco en sentadilla|shoulders|abdominals,calves,hamstrings,quadriceps,triceps|kettlebell|p
c-kettlebell-windmill|Molino con kettlebell|abdominals|glutes,hamstrings,shoulders,triceps|kettlebell|p
c-kipping-muscle-up|Muscle-up con impulso|lats|abdominals,biceps,forearms,middle-back,shoulders,traps,triceps|otro|r
c-knee-hip-raise-on-parallel-bars|Elevación de rodillas en paralelas|abdominals||otro|r
c-knee-tuck-jump|Salto con rodillas al pecho|hamstrings|abductors,adductors,calves,glutes,quadriceps|nada|r
c-kneeling-arm-drill|Braceo de carrera de rodillas|shoulders|abdominals|nada|t
c-kneeling-cable-crunch-with-alternating-oblique-twists|Crunch de rodillas en polea con giros alternos|abdominals||polea|p
c-kneeling-cable-triceps-extension|Extensión de tríceps en polea de rodillas|triceps||polea|p
c-kneeling-high-pulley-row|Remo de rodillas en polea alta|lats|biceps,middle-back|polea|p
c-kneeling-jump-squat|Salto desde rodillas con barra|glutes|calves,hamstrings,quadriceps|barra|p
c-kneeling-single-arm-high-pulley-row|Remo de rodillas en polea alta a una mano|lats|biceps,middle-back|polea|p
c-kneeling-squat|Sentadilla de rodillas con barra|glutes|abdominals,hamstrings,lower-back|barra|p
c-landmine-180s|Giros landmine de lado a lado|abdominals|glutes,lower-back,shoulders|barra|p
c-landmine-linear-jammer|Press landmine a dos manos|shoulders|abdominals,calves,chest,hamstrings,quadriceps,triceps|barra|p
c-lateral-bound|Salto lateral de una pierna a otra|adductors|abductors,calves,glutes,hamstrings,quadriceps|nada|r
c-lateral-box-jump|Salto lateral al cajón|adductors|abductors,calves,glutes,hamstrings,quadriceps|otro|r
c-lateral-cone-hops|Saltos laterales sobre conos|adductors|abductors,calves,glutes,hamstrings,quadriceps|otro|r
c-lateral-raise-with-bands|Elevaciones laterales con goma|shoulders||goma|r
c-leg-extensions|Extensión de cuádriceps|quadriceps||maquina|p**
c-leg-lift|Elevación de pierna atrás|glutes|hamstrings|nada|r
c-leg-over-floor-press|Press en el suelo con kettlebell y pierna cruzada|chest|shoulders,triceps|kettlebell|p
c-leg-press|Prensa de piernas|quadriceps|calves,glutes,hamstrings|maquina|p**
c-leg-pull-in|Encogimiento de piernas tumbado|abdominals||nada|r
c-leverage-chest-press|Press de pecho en máquina de palanca|chest|shoulders,triceps|maquina|p
c-leverage-deadlift|Peso muerto en máquina de palanca|quadriceps|glutes,hamstrings|maquina|p
c-leverage-decline-chest-press|Press declinado en máquina de palanca|chest|shoulders,triceps|maquina|p
c-leverage-high-row|Remo alto en máquina de palanca|middle-back|lats|maquina|p
c-leverage-incline-chest-press|Press inclinado en máquina de palanca|chest|shoulders,triceps|maquina|p
c-leverage-iso-row|Remo en máquina de palanca a una mano|lats|biceps,middle-back|maquina|p
c-leverage-shoulder-press|Press de hombros en máquina de palanca|shoulders|triceps|maquina|p
c-leverage-shrug|Encogimientos en máquina de palanca|traps|forearms|maquina|p
c-linear-3-part-start-technique|Técnica de salida en tres pasos|hamstrings|calves,quadriceps|nada|r
c-linear-acceleration-wall-drill|Aceleración contra la pared|hamstrings|calves,glutes,quadriceps|nada|t
c-linear-depth-jump|Salto en profundidad lineal|quadriceps|calves,glutes,hamstrings|otro|r
c-log-lift|Levantamiento de tronco|shoulders|abdominals,chest,glutes,hamstrings,lower-back,middle-back,quadriceps,traps,triceps|otro|p
c-london-bridges|Subida de cuerda en cajón|lats|biceps,forearms,middle-back|otro|r
c-low-cable-crossover|Cruce de poleas bajas|chest|shoulders|polea|p
c-low-cable-triceps-extension|Extensión de tríceps en polea baja tumbado|triceps||polea|p
c-low-pulley-row-to-neck|Remo al cuello en polea baja|shoulders|biceps,middle-back,traps|polea|p
c-lunge-pass-through|Zancada con pase de kettlebell|hamstrings|calves,glutes,quadriceps|kettlebell|p
c-lunge-sprint|Zancada con salto en multipower|quadriceps|calves,glutes,hamstrings|maquina|p
c-lying-cable-curl|Curl en polea tumbado en el suelo|biceps||polea|p
c-lying-cambered-barbell-row|Remo tumbado con barra curvada|middle-back|biceps,lats,traps|barra|p
c-lying-close-grip-bar-curl-on-high-pulley|Curl en polea alta tumbado, agarre cerrado|biceps||polea|p
c-lying-close-grip-barbell-triceps-extension-behind-the-head|Press francés tras la cabeza, agarre cerrado|triceps||barra|p
c-lying-close-grip-barbell-triceps-press-to-chin|Press francés a la barbilla, agarre cerrado|triceps||barra-z|p
c-lying-dumbbell-tricep-extension|Press francés con mancuernas|triceps|chest,shoulders|mancuernas|p
c-lying-face-down-plate-neck-resistance|Extensión de cuello con disco, boca abajo|neck||otro|p
c-lying-face-up-plate-neck-resistance|Flexión de cuello con disco, boca arriba|neck||otro|p
c-lying-high-bench-barbell-curl|Curl con barra tumbado en banco alto|biceps||barra|p
c-lying-leg-curls|Curl femoral tumbado|hamstrings||maquina|p**
c-lying-machine-squat|Sentadilla en máquina tumbado|quadriceps|calves,glutes,hamstrings|maquina|p
c-lying-one-arm-lateral-raise|Elevación lateral tumbado a una mano|shoulders||mancuernas|p
c-lying-rear-delt-raise|Pájaros tumbado boca abajo|shoulders||mancuernas|p
c-lying-supine-dumbbell-curl|Curl tumbado boca arriba con mancuernas|biceps||mancuernas|p
c-lying-t-bar-row|Remo en T tumbado|middle-back|biceps,lats|maquina|p
c-lying-triceps-press|Press francés a la frente|triceps||barra-z|p
c-machine-bench-press|Press de pecho en máquina|chest|shoulders,triceps|maquina|p*
c-machine-bicep-curl|Curl de bíceps en máquina|biceps||maquina|p
c-machine-preacher-curls|Curl en banco Scott en máquina|biceps||maquina|p*
c-machine-shoulder-military-press|Press de hombros en máquina|shoulders|triceps|maquina|p*
c-machine-triceps-extension|Extensión de tríceps en máquina|triceps||maquina|p
c-medicine-ball-chest-pass|Pase de pecho con balón medicinal|chest|shoulders,triceps|balon|p
c-medicine-ball-full-twist|Giro completo con balón medicinal|abdominals|shoulders|balon|p
c-medicine-ball-scoop-throw|Lanzamiento desde abajo con balón medicinal|shoulders|abdominals,hamstrings,quadriceps|balon|p
c-middle-back-shrug|Retracción escapular con mancuernas|middle-back||mancuernas|p
c-mixed-grip-chin|Dominadas con agarre mixto|middle-back|biceps,lats|otro|r
c-monster-walk|Paso lateral con goma|abductors||goma|r
c-mountain-climbers|Escaladores|quadriceps|chest,hamstrings,shoulders|nada|t
c-moving-claw-series|Zarpazos en movimiento|hamstrings|calves,quadriceps|nada|t
c-muscle-snatch|Arrancada de fuerza sin flexión|hamstrings|glutes,lower-back,quadriceps,shoulders,triceps|barra|p
c-muscle-up|Muscle-up|lats|abdominals,biceps,forearms,middle-back,shoulders,traps,triceps|otro|r
c-narrow-stance-hack-squats|Sentadilla hack con pies juntos|quadriceps|calves,glutes,hamstrings|maquina|p
c-narrow-stance-leg-press|Prensa de piernas con pies juntos|quadriceps|calves,glutes,hamstrings|maquina|p
c-narrow-stance-squats|Sentadilla con pies juntos|quadriceps|calves,glutes,hamstrings,lower-back|barra|p
c-natural-glute-ham-raise|Curl femoral nórdico|hamstrings|calves,glutes,lower-back|nada|r
c-neck-press|Press de banca al cuello|chest|shoulders,triceps|barra|p
c-oblique-crunches|Crunch oblicuo|abdominals||nada|r
c-oblique-crunches-on-the-floor|Crunch oblicuo con piernas en banco|abdominals||nada|r
c-olympic-squat|Sentadilla olímpica|quadriceps|calves,glutes,hamstrings|barra|p
c-one-arm-chin-up|Dominada a una mano|middle-back|biceps,forearms,lats|otro|r
c-one-arm-dumbbell-bench-press|Press de banca con mancuerna a una mano|chest|shoulders,triceps|mancuernas|p
c-one-arm-dumbbell-preacher-curl|Curl en banco Scott con mancuerna a una mano|biceps||mancuernas|p
c-one-arm-dumbbell-row|Remo con mancuerna a una mano|middle-back|biceps,lats,shoulders|mancuernas|p*
c-one-arm-flat-bench-dumbbell-flye|Aperturas con mancuerna a una mano|chest||mancuernas|p
c-one-arm-floor-press|Press en el suelo con barra a una mano|triceps|chest,shoulders|barra|p
c-one-arm-high-pulley-cable-side-bends|Inclinación lateral en polea alta a una mano|abdominals||polea|p
c-one-arm-incline-lateral-raise|Elevación lateral en banco inclinado a una mano|shoulders||mancuernas|p
c-one-arm-kettlebell-clean|Cargada con kettlebell a una mano|hamstrings|glutes,lower-back,shoulders,traps|kettlebell|p
c-one-arm-kettlebell-clean-and-jerk|Dos tiempos con kettlebell a una mano|shoulders||kettlebell|p
c-one-arm-kettlebell-floor-press|Press en el suelo con kettlebell a una mano|chest|triceps|kettlebell|p
c-one-arm-kettlebell-jerk|Jerk con kettlebell a una mano|shoulders|calves,quadriceps,triceps|kettlebell|p
c-one-arm-kettlebell-military-press-to-the-side|Press militar lateral con kettlebell a una mano|shoulders|triceps|kettlebell|p
c-one-arm-kettlebell-para-press|Press con kettlebell a una mano, palma al frente|shoulders|triceps|kettlebell|p
c-one-arm-kettlebell-push-press|Push press con kettlebell a una mano|shoulders|calves,quadriceps,triceps|kettlebell|p
c-one-arm-kettlebell-row|Remo con kettlebell a una mano|middle-back|biceps,lats|kettlebell|p
c-one-arm-kettlebell-snatch|Arrancada con kettlebell a una mano|shoulders|calves,glutes,hamstrings,lower-back,traps,triceps|kettlebell|p
c-one-arm-kettlebell-split-jerk|Jerk en tijera con kettlebell a una mano|shoulders|glutes,hamstrings,quadriceps,triceps|kettlebell|p
c-one-arm-kettlebell-split-snatch|Arrancada en tijera con kettlebell a una mano|shoulders|hamstrings,quadriceps|kettlebell|p
c-one-arm-kettlebell-swings|Balanceo con kettlebell a una mano|hamstrings|calves,glutes,lower-back,shoulders|kettlebell|p*
c-one-arm-lat-pulldown|Jalón a una mano|lats|biceps,middle-back|polea|p
c-one-arm-long-bar-row|Remo en punta a una mano|middle-back|biceps,lats|barra|p
c-one-arm-medicine-ball-slam|Golpe al suelo con balón medicinal a una mano|abdominals|lats,shoulders|balon|p
c-one-arm-open-palm-kettlebell-clean|Cargada con kettlebell a mano abierta, una mano|hamstrings|forearms,glutes,lower-back,quadriceps,shoulders|kettlebell|p
c-one-arm-overhead-kettlebell-squats|Sentadilla con kettlebell sobre la cabeza|quadriceps|calves,glutes,hamstrings,shoulders|kettlebell|p
c-one-arm-pronated-dumbbell-triceps-extension|Press francés a una mano, agarre prono|triceps||mancuernas|p
c-one-arm-side-deadlift|Peso muerto lateral a una mano|quadriceps|abdominals,calves,glutes,hamstrings,lower-back,traps|barra|p
c-one-arm-side-laterals|Elevación lateral a una mano|shoulders||mancuernas|p
c-one-arm-supinated-dumbbell-triceps-extension|Press francés a una mano, agarre supino|triceps||mancuernas|p
c-one-leg-barbell-squat|Sentadilla a una pierna con barra|quadriceps|calves,glutes,hamstrings|barra|p
c-one-legged-cable-kickback|Patada de glúteo en polea|glutes|hamstrings|polea|p*
c-open-palm-kettlebell-clean|Cargada con kettlebell a mano abierta|hamstrings|glutes,lower-back,quadriceps,shoulders|kettlebell|p
c-otis-up|Abdominales con disco en alto|abdominals|chest,shoulders,triceps|otro|p
c-overhead-cable-curl|Curl en polea alta por encima de la cabeza|biceps||polea|p
c-overhead-slam|Golpe al suelo con balón medicinal|lats||balon|p
c-overhead-squat|Sentadilla con barra sobre la cabeza|quadriceps|abdominals,calves,glutes,hamstrings,lower-back,shoulders,triceps|barra|p
c-pallof-press|Press Pallof|abdominals|chest,shoulders,triceps|polea|p
c-pallof-press-with-rotation|Press Pallof con giro|abdominals|chest,shoulders,triceps|polea|p
c-palms-down-dumbbell-wrist-curl-over-a-bench|Extensión de muñeca con mancuernas sobre banco|forearms||mancuernas|p
c-palms-down-wrist-curl-over-a-bench|Extensión de muñeca con barra sobre banco|forearms||barra|p
c-palms-up-barbell-wrist-curl-over-a-bench|Curl de muñeca con barra sobre banco|forearms||barra|p
c-palms-up-dumbbell-wrist-curl-over-a-bench|Curl de muñeca con mancuernas sobre banco|forearms||mancuernas|p
c-parallel-bar-dip|Fondos en paralelas|triceps|chest,shoulders|otro|r*
c-physioball-hip-bridge|Puente de glúteos con fitball|glutes|hamstrings|fitball|r
c-pin-presses|Press de banca desde soportes|triceps|chest,forearms,lats,middle-back,shoulders|barra|p
c-plank|Plancha|abdominals||nada|t**
c-plate-pinch|Pinza con discos|forearms||otro|t
c-plate-twist|Giro de tronco con disco|abdominals||otro|p
c-platform-hamstring-slides|Deslizamiento femoral sobre plataforma|hamstrings|glutes|otro|r
c-plie-dumbbell-squat|Sentadilla plié con mancuerna|quadriceps|abdominals,calves,glutes,hamstrings|mancuernas|p
c-plyo-kettlebell-pushups|Flexiones con salto sobre kettlebell|chest|shoulders,triceps|kettlebell|p
c-plyo-push-up|Flexiones con palmada|chest|shoulders,triceps|nada|r
c-power-clean|Cargada de potencia|hamstrings|calves,forearms,glutes,lower-back,middle-back,quadriceps,shoulders,traps,triceps|barra|p
c-power-clean-from-blocks|Cargada de potencia desde bloques|hamstrings|quadriceps|barra|p
c-power-jerk|Jerk de potencia|quadriceps|abdominals,calves,glutes,hamstrings,shoulders,triceps|barra|p
c-power-partials|Elevaciones laterales parciales|shoulders||mancuernas|p
c-power-snatch|Arrancada de potencia|hamstrings|calves,glutes,lower-back,quadriceps,shoulders,traps,triceps|barra|p
c-power-snatch-from-blocks|Arrancada de potencia desde bloques|quadriceps|calves,forearms,glutes,hamstrings,lower-back,shoulders,traps,triceps|barra|p
c-power-stairs|Escalera de potencia|hamstrings|adductors,calves,glutes,lower-back,quadriceps,shoulders,traps|otro|r
c-preacher-curl|Curl en banco Scott con barra|biceps||barra|p
c-preacher-hammer-dumbbell-curl|Curl martillo en banco Scott|biceps|forearms|mancuernas|p
c-press-sit-up|Abdominales con press de barra|abdominals|chest,shoulders,triceps|barra|p
c-prone-manual-hamstring|Curl femoral con ayuda de un compañero|hamstrings||nada|r
c-pull-through|Extensión de cadera en polea entre las piernas|glutes|hamstrings,lower-back|polea|p
c-pullups|Dominadas|lats|biceps,middle-back|nada|r**
c-push-press|Push press|shoulders|quadriceps,triceps|barra|p
c-push-press-behind-the-neck|Push press tras nuca|shoulders|calves,quadriceps,triceps|barra|p
c-push-up-to-side-plank|Flexión con plancha lateral|chest|abdominals,shoulders,triceps|nada|r
c-push-up-wide|Flexiones con manos separadas|chest|abdominals,shoulders,triceps|nada|r
c-push-ups-close-triceps-position|Flexiones con manos juntas|triceps|chest,shoulders|nada|r
c-push-ups-with-feet-elevated|Flexiones con pies elevados|chest|shoulders,triceps|nada|r
c-push-ups-with-feet-on-an-exercise-ball|Flexiones con pies en fitball|chest|shoulders,triceps|fitball|r
c-pushups|Flexiones|chest|shoulders,triceps|nada|r**
c-pushups-close-and-wide-hand-positions|Flexiones alternando manos juntas y separadas|chest|shoulders,triceps|nada|r
c-quick-leap|Salto rápido al cajón|quadriceps|calves,hamstrings|otro|r
c-rack-delivery|Recepción de cargada desde soporte|shoulders|forearms,traps|barra|p
c-rack-pull-with-bands|Rack pull con gomas|lower-back|forearms,glutes,hamstrings,quadriceps,traps|barra|p
c-rack-pulls|Rack pull|lower-back|forearms,glutes,hamstrings,traps|barra|p
c-return-push-from-stance|Devolución de pase con balón medicinal|shoulders|chest,triceps|balon|p
c-reverse-band-bench-press|Press de banca con gomas de ayuda|triceps|chest,forearms,lats,middle-back,shoulders|barra|p
c-reverse-band-box-squat|Sentadilla al cajón con gomas de ayuda|quadriceps|abductors,adductors,calves,forearms,glutes,hamstrings,lower-back|barra|p
c-reverse-band-deadlift|Peso muerto con gomas de ayuda|lower-back|abductors,adductors,calves,glutes,hamstrings,quadriceps|barra|p
c-reverse-band-power-squat|Sentadilla de potencia con gomas de ayuda|quadriceps|adductors,calves,glutes,hamstrings,lower-back|barra|p
c-reverse-band-sumo-deadlift|Peso muerto sumo con gomas de ayuda|hamstrings|abductors,adductors,calves,forearms,glutes,lower-back,quadriceps,traps|barra|p
c-reverse-barbell-curl|Curl con barra, agarre prono|biceps|forearms|barra|p
c-reverse-barbell-preacher-curls|Curl en banco Scott con barra Z, agarre prono|biceps|forearms|barra-z|p
c-reverse-cable-curl|Curl en polea, agarre prono|biceps|forearms|polea|p
c-reverse-crunch|Crunch inverso|abdominals||nada|r
c-reverse-flyes|Pájaros con mancuernas|shoulders||mancuernas|p*
c-reverse-flyes-with-external-rotation|Pájaros con rotación externa|shoulders||mancuernas|p
c-reverse-grip-bent-over-rows|Remo con barra, agarre supino|middle-back|biceps,lats,shoulders|barra|p
c-reverse-grip-triceps-pushdown|Extensión de tríceps en polea, agarre supino|triceps||polea|p
c-reverse-hyperextension|Hiperextensión inversa|hamstrings|calves,glutes|maquina|p
c-reverse-machine-flyes|Pájaros en máquina|shoulders||maquina|p*
c-reverse-plate-curls|Curl con disco, agarre prono|biceps|forearms|otro|p
c-reverse-triceps-bench-press|Press de banca, agarre supino|triceps|chest,shoulders|barra|p
c-rickshaw-carry|Paseo con marco de carga|forearms|abdominals,calves,glutes,hamstrings,lower-back,quadriceps,traps|otro|t
c-rickshaw-deadlift|Peso muerto con marco de carga|quadriceps|forearms,glutes,hamstrings,lower-back,traps|otro|p
c-ring-dips|Fondos en anillas|triceps|chest,shoulders|otro|r
c-rocket-jump|Salto cohete|quadriceps|calves,hamstrings|nada|r
c-rocking-standing-calf-raise|Gemelos de pie con balanceo y barra|calves||barra|p
c-rocky-pull-ups-pulldowns|Dominadas Rocky|lats|biceps,middle-back,shoulders|otro|r
c-romanian-deadlift|Peso muerto rumano|hamstrings|calves,glutes,lower-back|barra|p*
c-romanian-deadlift-from-deficit|Peso muerto rumano con déficit|hamstrings|forearms,glutes,lower-back,traps|barra|p
c-rope-climb|Trepa de cuerda|lats|biceps,forearms,middle-back,shoulders|otro|r
c-rope-crunch|Crunch con cuerda de rodillas|abdominals||polea|p
c-rope-straight-arm-pulldown|Pullover en polea con cuerda|lats||polea|p
c-russian-twist|Giro ruso|abdominals|lower-back|nada|r*
c-sandbag-load|Carga de saco de arena|quadriceps|abdominals,biceps,calves,forearms,glutes,hamstrings,lower-back,middle-back,shoulders,traps|otro|p
c-scapular-pull-up|Dominada escapular|traps|lats,middle-back|nada|r
c-scissors-jump|Salto de tijera|quadriceps|glutes,hamstrings|nada|r
c-seated-band-hamstring-curl|Curl femoral sentado con goma|hamstrings||otro|r
c-seated-barbell-military-press|Press militar sentado|shoulders|triceps|barra|p
c-seated-barbell-twist|Giro de tronco sentado con barra|abdominals||barra|p
c-seated-bent-over-one-arm-dumbbell-triceps-extension|Patada de tríceps sentado a una mano|triceps||mancuernas|p
c-seated-bent-over-rear-delt-raise|Pájaros sentado|shoulders||mancuernas|p
c-seated-bent-over-two-arm-dumbbell-triceps-extension|Patada de tríceps sentado a dos manos|triceps||mancuernas|p
c-seated-cable-rows|Remo en polea baja sentado|middle-back|biceps,lats,shoulders|polea|p**
c-seated-cable-shoulder-press|Press de hombros sentado en polea|shoulders|triceps|polea|p
c-seated-calf-raise|Gemelos sentado en máquina|calves||maquina|p*
c-seated-close-grip-concentration-barbell-curl|Curl concentrado sentado con barra|biceps||barra|p
c-seated-dumbbell-curl|Curl sentado con mancuernas|biceps||mancuernas|p
c-seated-dumbbell-inner-biceps-curl|Curl interno sentado con mancuernas|biceps||mancuernas|p
c-seated-dumbbell-palms-down-wrist-curl|Extensión de muñeca sentado con mancuernas|forearms||mancuernas|p
c-seated-dumbbell-palms-up-wrist-curl|Curl de muñeca sentado con mancuernas|forearms||mancuernas|p
c-seated-dumbbell-press|Press de hombros sentado con mancuernas|shoulders|triceps|mancuernas|p*
c-seated-flat-bench-leg-pull-in|Encogimiento de piernas sentado en banco|abdominals||nada|r
c-seated-good-mornings|Buenos días sentado|lower-back|glutes|barra|p
c-seated-head-harness-neck-resistance|Extensión de cuello con arnés|neck||otro|p
c-seated-leg-curl|Curl femoral sentado|hamstrings||maquina|p*
c-seated-leg-tucks|Encogimiento de piernas sentado|abdominals||nada|r
c-seated-one-arm-cable-pulley-rows|Remo en polea sentado a una mano|middle-back|biceps,lats,traps|polea|p
c-seated-one-arm-dumbbell-palms-down-wrist-curl|Extensión de muñeca sentado a una mano|forearms||mancuernas|p
c-seated-one-arm-dumbbell-palms-up-wrist-curl|Curl de muñeca sentado a una mano|forearms||mancuernas|p
c-seated-palm-up-barbell-wrist-curl|Curl de muñeca sentado con barra|forearms||barra|p*
c-seated-palms-down-barbell-wrist-curl|Extensión de muñeca sentado con barra|forearms||barra|p
c-seated-side-lateral-raise|Elevaciones laterales sentado|shoulders||mancuernas|p
c-seated-triceps-press|Extensión de tríceps sentado con mancuerna|triceps||mancuernas|p*
c-seated-two-arm-palms-up-low-pulley-wrist-curl|Curl de muñeca sentado en polea baja|forearms||polea|p
c-see-saw-press-alternating-side-press|Press alterno en balancín con mancuernas|shoulders|abdominals,triceps|mancuernas|p
c-shotgun-row|Remo en polea a una mano con giro|lats|biceps,middle-back|polea|p
c-shoulder-press-with-bands|Press de hombros con goma|shoulders|triceps|goma|r
c-side-bridge|Plancha lateral|abdominals|shoulders|nada|t*
c-side-hop-sprint|Saltos laterales y esprint|quadriceps|abductors,adductors,calves,hamstrings|otro|r
c-side-jackknife|Navaja lateral|abdominals||nada|r
c-side-lateral-raise|Elevaciones laterales|shoulders||mancuernas|p**
c-side-laterals-to-front-raise|Elevación lateral a frontal|shoulders|traps|mancuernas|p
c-side-standing-long-jump|Salto lateral de longitud|quadriceps|calves,glutes,hamstrings|nada|r
c-side-to-side-box-shuffle|Paso lateral sobre cajón|quadriceps|abductors,adductors,calves,hamstrings|otro|r
c-side-to-side-chins|Dominadas de lado a lado|lats|biceps,forearms,middle-back,shoulders|otro|r
c-single-arm-cable-crossover|Cruce de polea a una mano|chest||polea|p
c-single-arm-linear-jammer|Press landmine a una mano|shoulders|chest,triceps|barra|p
c-single-arm-push-up|Flexiones a una mano|chest|shoulders,triceps|nada|r
c-single-cone-sprint-drill|Esprint alrededor de un cono|quadriceps|calves,glutes,hamstrings|otro|r
c-single-dumbbell-raise|Elevación frontal con una mancuerna a dos manos|shoulders|forearms,traps|mancuernas|p
c-single-leg-butt-kick|Salto con talón al glúteo a una pierna|quadriceps|calves,hamstrings|nada|r
c-single-leg-glute-bridge|Puente de glúteos a una pierna|glutes|hamstrings|nada|r
c-single-leg-high-box-squat|Sentadilla a una pierna en cajón alto|quadriceps|glutes,hamstrings|otro|r
c-single-leg-hop-progression|Saltos progresivos a una pierna|quadriceps|abductors,adductors,calves,hamstrings|otro|r
c-single-leg-lateral-hop|Saltos laterales a una pierna|quadriceps|abductors,adductors,calves,hamstrings|otro|r
c-single-leg-leg-extension|Extensión de cuádriceps a una pierna|quadriceps||maquina|p
c-single-leg-push-off|Impulso a una pierna en cajón|quadriceps|calves,hamstrings|otro|r
c-single-leg-stride-jump|Zancada con salto en cajón|quadriceps|abductors,adductors,calves,hamstrings|otro|r
c-sit-up|Abdominales completos|abdominals||nada|r
c-sled-drag-harness|Arrastre de trineo con arnés|quadriceps|calves,glutes,hamstrings|otro|t
c-sled-overhead-backward-walk|Arrastre de trineo atrás con brazos en alto|shoulders|calves,middle-back,quadriceps|otro|t
c-sled-overhead-triceps-extension|Extensión de tríceps con trineo|triceps||otro|p
c-sled-push|Empuje de trineo|quadriceps|calves,chest,glutes,hamstrings,triceps|otro|t
c-sled-reverse-flye|Pájaros con trineo|shoulders||otro|p
c-sled-row|Remo con trineo|middle-back|biceps,lats|otro|p
c-sledgehammer-swings|Golpes con maza|abdominals|calves,forearms,lats,middle-back,shoulders|otro|r
c-smith-incline-shoulder-raise|Elevación de hombros en multipower inclinado|shoulders|chest|barra|p
c-smith-machine-behind-the-back-shrug|Encogimientos en multipower por detrás|traps|shoulders|maquina|p
c-smith-machine-bench-press|Press de banca en multipower|chest|shoulders,triceps|maquina|p
c-smith-machine-bent-over-row|Remo en multipower|middle-back|biceps,lats,shoulders|maquina|p
c-smith-machine-calf-raise|Gemelos en multipower|calves||maquina|p
c-smith-machine-close-grip-bench-press|Press cerrado en multipower|triceps|chest,shoulders|maquina|p
c-smith-machine-decline-press|Press declinado en multipower|chest|shoulders,triceps|maquina|p
c-smith-machine-hang-power-clean|Cargada colgante en multipower|hamstrings|glutes,lower-back,quadriceps,shoulders,traps|maquina|p
c-smith-machine-hip-raise|Elevación de cadera en multipower|abdominals||maquina|p
c-smith-machine-incline-bench-press|Press inclinado en multipower|chest|shoulders,triceps|maquina|p
c-smith-machine-leg-press|Prensa de piernas en multipower|quadriceps|calves,glutes,hamstrings|maquina|p
c-smith-machine-one-arm-upright-row|Remo al mentón en multipower a una mano|shoulders|biceps,traps|maquina|p
c-smith-machine-overhead-shoulder-press|Press de hombros en multipower|shoulders|triceps|maquina|p
c-smith-machine-pistol-squat|Sentadilla pistol en multipower|quadriceps|calves,glutes,hamstrings|maquina|p
c-smith-machine-reverse-calf-raises|Elevación de puntas en multipower|calves||maquina|p
c-smith-machine-squat|Sentadilla en multipower|quadriceps|calves,glutes,hamstrings,lower-back|maquina|p*
c-smith-machine-stiff-legged-deadlift|Peso muerto con piernas rígidas en multipower|hamstrings|glutes,lower-back|maquina|p
c-smith-machine-upright-row|Remo al mentón en multipower|traps|biceps,middle-back,shoulders|maquina|p
c-smith-single-leg-split-squat|Sentadilla búlgara en multipower|quadriceps|calves,glutes,hamstrings|maquina|p
c-snatch|Arrancada|quadriceps|biceps,glutes,hamstrings,lower-back,shoulders,traps,triceps|barra|p
c-snatch-balance|Balance de arrancada|quadriceps|calves,glutes,hamstrings,shoulders,triceps|barra|p
c-snatch-deadlift|Peso muerto de arrancada|hamstrings|forearms,glutes,lower-back,quadriceps,traps|barra|p
c-snatch-from-blocks|Arrancada desde bloques|quadriceps|calves,forearms,glutes,hamstrings,lower-back,shoulders,traps,triceps|barra|p
c-snatch-pull|Tirón de arrancada|hamstrings|calves,glutes,lower-back,quadriceps,traps|barra|p
c-snatch-shrug|Encogimientos de arrancada|traps|forearms,shoulders|barra|p
c-speed-band-overhead-triceps|Extensión de tríceps sobre la cabeza con goma|triceps||goma|r
c-speed-box-squat|Sentadilla al cajón de velocidad|quadriceps|calves,glutes,hamstrings|barra|p
c-speed-squats|Sentadilla de velocidad|quadriceps|calves,glutes,hamstrings,lower-back|barra|p
c-spell-caster|Giros alternos con mancuernas|abdominals|glutes,shoulders|mancuernas|p
c-spider-crawl|Plancha escaladora araña|abdominals|chest,shoulders,triceps|nada|r
c-spider-curl|Curl araña con barra Z|biceps||barra-z|p
c-split-clean|Cargada en tijera|quadriceps|calves,forearms,glutes,hamstrings,lower-back,shoulders,traps|barra|p
c-split-jerk|Jerk en tijera|quadriceps|glutes,hamstrings,shoulders,triceps|barra|p
c-split-jump|Zancada con salto|quadriceps|calves,glutes,hamstrings|nada|r
c-split-snatch|Arrancada en tijera|hamstrings|calves,forearms,glutes,lower-back,quadriceps,shoulders,traps,triceps|barra|p
c-split-squat-with-dumbbells|Sentadilla dividida con mancuernas|quadriceps|glutes,hamstrings|mancuernas|p*
c-split-squats|Zancadas con salto alternas|hamstrings|calves,glutes,quadriceps|nada|r
c-squat-jerk|Jerk en sentadilla|quadriceps|calves,glutes,hamstrings,shoulders,triceps|barra|p
c-squat-with-bands|Sentadilla con barra y gomas|quadriceps|adductors,calves,glutes,hamstrings,lower-back|barra|p
c-squat-with-chains|Sentadilla con barra y cadenas|quadriceps|adductors,calves,glutes,hamstrings,lower-back|barra|p
c-squat-with-plate-movers|Sentadilla con discos deslizantes|quadriceps|abductors,adductors,calves,glutes,hamstrings|barra|p
c-squats-with-bands|Sentadilla con gomas|quadriceps|calves,glutes,hamstrings,lower-back|goma|r
c-standing-alternating-dumbbell-press|Press de hombros alterno de pie|shoulders|triceps|mancuernas|p
c-standing-barbell-calf-raise|Gemelos de pie con barra|calves||barra|p
c-standing-barbell-press-behind-neck|Press tras nuca de pie|shoulders|triceps|barra|p
c-standing-bent-over-one-arm-dumbbell-triceps-extension|Patada de tríceps de pie a una mano|triceps|shoulders|mancuernas|p
c-standing-bent-over-two-arm-dumbbell-triceps-extension|Patada de tríceps de pie a dos manos|triceps||mancuernas|p
c-standing-biceps-cable-curl|Curl de bíceps en polea baja|biceps||polea|p*
c-standing-bradford-press|Press Bradford de pie|shoulders|triceps|barra|p
c-standing-cable-chest-press|Press de pecho en polea de pie|chest|shoulders,triceps|polea|p
c-standing-cable-lift|Leñador en polea, de abajo arriba|abdominals|shoulders|polea|p
c-standing-cable-wood-chop|Leñador en polea, de arriba abajo|abdominals|shoulders|polea|p
c-standing-calf-raises|Gemelos de pie en máquina|calves||maquina|p**
c-standing-concentration-curl|Curl concentrado de pie|biceps|forearms|mancuernas|p
c-standing-dumbbell-calf-raise|Gemelos de pie con mancuernas|calves||mancuernas|p
c-standing-dumbbell-press|Press de hombros de pie con mancuernas|shoulders|triceps|mancuernas|p
c-standing-dumbbell-reverse-curl|Curl con mancuernas, agarre prono|biceps|forearms|mancuernas|p
c-standing-dumbbell-straight-arm-front-delt-raise-above-head|Elevación frontal hasta arriba con mancuernas|shoulders||mancuernas|p
c-standing-dumbbell-triceps-extension|Extensión de tríceps de pie con mancuerna|triceps||mancuernas|p
c-standing-dumbbell-upright-row|Remo al mentón con mancuernas|traps|biceps,shoulders|mancuernas|p
c-standing-front-barbell-raise-over-head|Elevación frontal con barra sobre la cabeza|shoulders||barra|p
c-standing-inner-biceps-curl|Curl interno de pie con mancuernas|biceps||mancuernas|p
c-standing-leg-curl|Curl femoral de pie|hamstrings||maquina|p
c-standing-long-jump|Salto de longitud|quadriceps|calves,glutes,hamstrings|nada|r
c-standing-low-pulley-deltoid-raise|Elevación lateral en polea baja|shoulders|forearms|polea|p*
c-standing-low-pulley-one-arm-triceps-extension|Extensión de tríceps en polea baja a una mano|triceps|chest,shoulders|polea|p
c-standing-military-press|Press militar|shoulders|triceps|barra|p**
c-standing-olympic-plate-hand-squeeze|Agarre de dedos con disco de pie|forearms|biceps|otro|t
c-standing-one-arm-cable-curl|Curl en polea baja a una mano|biceps||polea|p
c-standing-one-arm-dumbbell-curl-over-incline-bench|Curl a una mano de pie apoyado en banco|biceps||mancuernas|p
c-standing-one-arm-dumbbell-triceps-extension|Extensión de tríceps de pie a una mano|triceps|chest,shoulders|mancuernas|p
c-standing-overhead-barbell-triceps-extension|Press francés de pie con barra|triceps|shoulders|barra|p
c-standing-palm-in-one-arm-dumbbell-press|Press de hombros de pie a una mano, agarre neutro|shoulders|triceps|mancuernas|p
c-standing-palms-in-dumbbell-press|Press de hombros de pie, agarre neutro|shoulders|triceps|mancuernas|p
c-standing-palms-up-barbell-behind-the-back-wrist-curl|Curl de muñeca de pie con barra por detrás|forearms||barra|p
c-standing-rope-crunch|Crunch con cuerda de pie|abdominals||polea|p
c-standing-towel-triceps-extension|Extensión de tríceps con toalla|triceps||nada|r
c-standing-two-arm-overhead-throw|Lanzamiento sobre la cabeza de pie|shoulders|chest,lats|balon|p
c-star-jump|Salto en estrella|quadriceps|calves,glutes,hamstrings,shoulders|nada|r
c-step-up-with-knee-raise|Subida al cajón con elevación de rodilla|glutes|hamstrings,quadriceps|nada|r
c-stiff-leg-barbell-good-morning|Buenos días con piernas rígidas|lower-back|glutes,hamstrings|barra|p
c-stiff-legged-barbell-deadlift|Peso muerto con piernas rígidas|hamstrings|glutes,lower-back|barra|p
c-stiff-legged-dumbbell-deadlift|Peso muerto con mancuernas, piernas rígidas|hamstrings|glutes,lower-back|mancuernas|p
c-straight-arm-dumbbell-pullover|Pullover con mancuerna, brazos rectos|chest|lats,shoulders,triceps|mancuernas|p
c-straight-arm-pulldown|Pullover en polea con brazos rectos|lats||polea|p*
c-straight-bar-bench-mid-rows|Remo tumbado en banco con barra recta|middle-back|biceps,lats|barra|p
c-straight-raises-on-incline-bench|Elevación frontal con barra en banco inclinado|shoulders|traps|barra|p
c-stride-jump-crossover|Zancada con salto cruzado en cajón|quadriceps|abductors,adductors,calves,hamstrings|otro|r
c-sumo-deadlift|Peso muerto sumo|hamstrings|adductors,forearms,glutes,lower-back,middle-back,quadriceps,traps|barra|p*
c-sumo-deadlift-with-bands|Peso muerto sumo con gomas|hamstrings|adductors,forearms,glutes,lower-back,middle-back,quadriceps,traps|barra|p
c-sumo-deadlift-with-chains|Peso muerto sumo con cadenas|hamstrings|abductors,adductors,forearms,glutes,lower-back,middle-back,quadriceps,traps|barra|p
c-supine-chest-throw|Lanzamiento de pecho tumbado|triceps|chest,shoulders|balon|p
c-supine-one-arm-overhead-throw|Lanzamiento tumbado sobre la cabeza a una mano|abdominals|chest,lats,shoulders|balon|p
c-supine-two-arm-overhead-throw|Lanzamiento tumbado sobre la cabeza a dos manos|abdominals|chest,lats,shoulders|balon|p
c-suspended-fallout|Rueda abdominal en TRX|abdominals|chest,lower-back,shoulders|otro|r
c-suspended-push-up|Flexiones en TRX|chest|shoulders,triceps|otro|r
c-suspended-reverse-crunch|Crunch inverso en TRX|abdominals||otro|r
c-suspended-row|Remo en TRX|middle-back|biceps,lats|otro|r
c-suspended-split-squat|Sentadilla búlgara en TRX|quadriceps|abductors,adductors,calves,glutes,hamstrings|otro|r
c-svend-press|Press Svend con disco|chest|forearms,shoulders,triceps|otro|p
c-t-bar-row-with-handle|Remo en T con agarre|middle-back|biceps,lats|barra|p*
c-tate-press|Press Tate|triceps|chest,shoulders|mancuernas|p
c-thigh-abductor|Máquina de abductores|abductors|glutes|maquina|p*
c-thigh-adductor|Máquina de aductores|adductors|glutes,hamstrings|maquina|p*
c-tire-flip|Volteo de neumático|quadriceps|calves,chest,forearms,glutes,hamstrings,lower-back,shoulders,traps,triceps|otro|r
c-trap-bar-deadlift|Peso muerto con barra hexagonal|quadriceps|glutes,hamstrings|otro|p
c-tricep-dumbbell-kickback|Patada de tríceps con mancuerna|triceps||mancuernas|p*
c-triceps-overhead-extension-with-rope|Extensión de tríceps con cuerda sobre la cabeza|triceps||polea|p*
c-triceps-pushdown|Extensión de tríceps en polea|triceps||polea|p**
c-triceps-pushdown-rope-attachment|Extensión de tríceps en polea con cuerda|triceps||polea|p*
c-triceps-pushdown-v-bar-attachment|Extensión de tríceps en polea con agarre en V|triceps||polea|p
c-tuck-crunch|Crunch con piernas recogidas|abdominals||nada|r
c-two-arm-dumbbell-preacher-curl|Curl en banco Scott con dos mancuernas|biceps||mancuernas|p
c-two-arm-kettlebell-clean|Cargada con dos kettlebells|shoulders|calves,glutes,hamstrings,lower-back,traps|kettlebell|p
c-two-arm-kettlebell-jerk|Jerk con dos kettlebells desde el pecho|shoulders|calves,quadriceps,triceps|kettlebell|p
c-two-arm-kettlebell-military-press|Press militar con dos kettlebells|shoulders|triceps|kettlebell|p
c-two-arm-kettlebell-row|Remo con dos kettlebells|middle-back|biceps,lats|kettlebell|p
c-underhand-cable-pulldowns|Jalón al pecho, agarre supino|lats|biceps,middle-back,shoulders|polea|p
c-upright-barbell-row|Remo al mentón con barra|shoulders|traps|barra|p*
c-upright-cable-row|Remo al mentón en polea|traps|shoulders|polea|p
c-upright-row-with-bands|Remo al mentón con goma|traps|shoulders|goma|r
c-v-bar-pulldown|Jalón al pecho con agarre en V|lats|biceps,middle-back,shoulders|polea|p
c-v-bar-pullup|Dominadas con agarre en V|lats|biceps,middle-back,shoulders|nada|r
c-vertical-swing|Balanceo con mancuerna|hamstrings|glutes,quadriceps,shoulders|mancuernas|p
c-weighted-ball-hyperextension|Hiperextensiones sobre fitball con peso|lower-back|glutes,hamstrings,middle-back|fitball|p
c-weighted-ball-side-bend|Inclinación lateral sobre fitball con peso|abdominals||fitball|p
c-weighted-bench-dip|Fondos en banco con lastre|triceps|chest,shoulders|otro|p
c-weighted-crunches|Crunch con peso|abdominals||balon|p
c-weighted-jump-squat|Sentadilla con salto y barra|quadriceps|calves,glutes,hamstrings,lower-back|barra|p
c-weighted-pull-ups|Dominadas lastradas|lats|biceps,middle-back|otro|p
c-weighted-sissy-squat|Sentadilla sissy con peso|quadriceps|calves,glutes,hamstrings|barra|p
c-weighted-sit-ups-with-bands|Abdominales con goma|abdominals||otro|p
c-weighted-squat|Sentadilla con cinturón de lastre|quadriceps|calves,glutes,hamstrings|otro|p
c-wide-grip-barbell-bench-press|Press de banca, agarre ancho|chest|shoulders,triceps|barra|p
c-wide-grip-decline-barbell-bench-press|Press declinado con barra, agarre ancho|chest|shoulders,triceps|barra|p
c-wide-grip-decline-barbell-pullover|Pullover declinado con barra, agarre ancho|chest|shoulders,triceps|barra|p
c-wide-grip-lat-pulldown|Jalón al pecho, agarre ancho|lats|biceps,middle-back,shoulders|polea|p**
c-wide-grip-pulldown-behind-the-neck|Jalón tras nuca, agarre ancho|lats|biceps,middle-back,shoulders|polea|p
c-wide-grip-rear-pull-up|Dominadas tras nuca, agarre ancho|lats|biceps,middle-back,shoulders|nada|r
c-wide-grip-standing-barbell-curl|Curl con barra, agarre ancho|biceps||barra|p
c-wide-stance-barbell-squat|Sentadilla con barra, pies separados|quadriceps|calves,glutes,hamstrings,lower-back|barra|p
c-wide-stance-stiff-legs|Peso muerto con piernas rígidas, apertura ancha|hamstrings|adductors,glutes,lower-back|barra|p
c-wind-sprints|Elevación de rodillas alternas colgado|abdominals||nada|r
c-wrist-roller|Rodillo de muñeca|forearms|shoulders|otro|p
c-wrist-rotations-with-straight-bar|Giros de muñeca con barra|forearms||barra|p
c-yoke-walk|Paseo con yugo|quadriceps|abdominals,abductors,adductors,calves,glutes,hamstrings,lower-back|otro|t
c-zercher-squats|Sentadilla Zercher|quadriceps|calves,glutes,hamstrings|barra|p
c-zottman-curl|Curl Zottman|biceps|forearms|mancuernas|p
c-zottman-preacher-curl|Curl Zottman en banco Scott|biceps|forearms|mancuernas|p
c-aqua-jogging|Correr en el agua|quadriceps|calves,hamstrings|otro|o
c-assault-runner|Cinta curva sin motor|quadriceps|calves,glutes,hamstrings|maquina|c
c-bicycling|Montar en bici|quadriceps|calves,glutes,hamstrings|otro|b**
c-bicycling-stationary|Bici estática|quadriceps|calves,glutes,hamstrings|maquina|e**
c-burpees|Burpees|quadriceps|abdominals,calves,chest,hamstrings,shoulders|nada|o*
c-butt-kicks|Talones al glúteo|hamstrings|calves,quadriceps|nada|o
c-elliptical-trainer|Elíptica|quadriceps|calves,glutes,hamstrings|maquina|l**
c-fan-bike|Bici de aire|quadriceps|calves,chest,hamstrings,shoulders|maquina|e*
c-high-knees|Skipping, rodillas arriba|quadriceps|abdominals,calves,hamstrings|nada|o
c-hiking|Senderismo|quadriceps|calves,glutes,hamstrings|nada|f*
c-hill-sprints|Sprints en cuesta|quadriceps|calves,glutes,hamstrings|nada|f
c-jogging-treadmill|Trotar en cinta|quadriceps|glutes,hamstrings|maquina|c*
c-jumping-jacks|Jumping jacks|quadriceps|calves,shoulders|nada|o*
c-kickboard-swimming|Nadar con tabla, solo piernas|quadriceps|calves,glutes|otro|n
c-prowler-sprint|Sprints empujando el trineo|hamstrings|calves,chest,glutes,quadriceps,shoulders|otro|f
c-recumbent-bike|Bici reclinada|quadriceps|calves,glutes,hamstrings|maquina|e
c-rope-jumping|Comba|quadriceps|calves,hamstrings|otro|o**
c-rowing-on-water|Remar en el agua|lats|abdominals,biceps,shoulders|otro|m
c-rowing-stationary|Máquina de remo|quadriceps|biceps,calves,glutes,hamstrings,lower-back,middle-back|maquina|m**
c-rucking|Andar con mochila cargada|quadriceps|calves,hamstrings,shoulders,traps|otro|f
c-running-outdoor|Correr fuera|quadriceps|calves,glutes,hamstrings|nada|f**
c-running-treadmill|Correr en cinta|quadriceps|calves,glutes,hamstrings|maquina|c**
c-shadow-boxing|Boxeo al aire|shoulders|abdominals,calves,triceps|nada|o
c-shuttle-runs|Carreras de ida y vuelta|quadriceps|calves,hamstrings|nada|f
c-skating|Patinar|quadriceps|abductors,adductors,calves,glutes,hamstrings|otro|s*
c-sprints|Sprints|quadriceps|calves,hamstrings|nada|f*
c-stairmaster|Escaladora|quadriceps|calves,glutes,hamstrings|maquina|o**
c-step-mill|Escalera sin fin|quadriceps|calves,glutes,hamstrings|maquina|o*
c-swimming-backstroke|Nadar a espalda|lats|calves,shoulders,triceps|nada|n*
c-swimming-breaststroke|Nadar a braza|chest|calves,quadriceps,shoulders|nada|n*
c-swimming-butterfly|Nadar a mariposa|lats|abdominals,chest,shoulders|nada|n
c-swimming-freestyle|Nadar a crol|lats|calves,shoulders,triceps|nada|n**
c-trail-running-walking|Correr o andar por el monte|quadriceps|calves,glutes,hamstrings|nada|f*
c-walking-outdoor|Andar fuera|quadriceps|calves,glutes,hamstrings|nada|f**
c-walking-treadmill|Andar en cinta|quadriceps|calves,glutes,hamstrings|maquina|c**`;

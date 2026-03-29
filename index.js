const { generateVideoFromImage, RateLimitError } = require('./qwen_automate');
const { mergeVideos } = require('./merge_videos');
const path = require('path');
const fs = require('fs');

const AUTH_STATES_DIR = path.join(__dirname, 'auth_states');

async function runPipeline() {
  // Ensure the auth_states directory exists and has at least one account
  if (!fs.existsSync(AUTH_STATES_DIR)) {
    console.error('Error: auth_states directory not found. Please run node auth_setup.js <name> first.');
    process.exit(1);
  }

  let accounts = fs.readdirSync(AUTH_STATES_DIR)
    .filter(file => file.endsWith('.json'))
    .map(file => path.join(AUTH_STATES_DIR, file));

  if (accounts.length === 0) {
    console.error('Error: No auth state files found in auth_states/. Please run node auth_setup.js <name> first.');
    process.exit(1);
  }

  let currentAccountIndex = 0;
  console.log(`Loaded ${accounts.length} accounts: ${accounts.map(p => path.basename(p)).join(', ')}`);

  const tasks = [
    // ... tasks defined here ...
    // { image: './images/img1.png', prompt: 'A sweeping aerial shot of Gearhold at dawn, floating islands, golden mist, cinematic lighting, volumetric light, no dialogue.' },
    // { image: './images/img2.png', prompt: 'Elara Voss repairing automaton in workshop, warm lamplight, dust motes, cinematic close-up, dialogue: "अझै एउटा मिलाए पुग्छ…"' },
    // { image: './images/img3.png', prompt: 'Kiran pointing at lightning as clockwork heart falls from sky, storm clouds swirling, dramatic lighting, dialogue: "त्यो… अब अस्तित्वमा हुनु हुँदैन।"' },
    {
      image: './images/img4.png',
      prompt: 'Cinematic macro shot of Elara and Kiran examining a glowing clockwork heart, warm brass reflections flickering across their faces, soft depth of field, emotional tension. Elara speaks clearly and fully: "यो मुटु… आँधी बोलाउन सक्छ… वा आकाश डुबाउन सक्छ।" Ensure full dialogue is spoken completely before scene ends. Transition: slow fade to dark with subtle mechanical ticking sound.'
    },

    {
      image: './images/img5.png',
      prompt: 'Wide handheld cinematic shot of a violent storm in Gearhold, debris flying, rain pouring heavily, Elara gripping the glowing heart as wind swirls around her. She shouts with urgency: "शान्त होऊ… कृपया शान्त होऊ!" Ensure full dialogue delivery. Transition: fast motion blur into next scene with thunder sound bridging.'
    },

    {
      image: './images/img6.png',
      prompt: 'Interior of a steam-powered airship cockpit, glowing controls pulsing, Elara piloting intensely while Kiran analyzes readings. Dramatic lighting and tension. Kiran says clearly: "स्थिर राख… यो हावासँगै प्रतिक्रिया दिइरहेको छ!" Dialogue must complete fully. Transition: cockpit lights flicker to white flash cut.'
    },

    {
      image: './images/img7.png',
      prompt: 'Dramatic wide shot of airship flying dangerously close to cliffs, lightning striking nearby bridge, debris falling. High intensity cinematic moment. Kiran yells: "हामी ठोक्किन लाग्यौं!" Ensure full line is delivered. Transition: sharp cut with lightning flash and rumble.'
    },

    {
      image: './images/img8.png',
      prompt: 'Interior close-up of the clockwork heart sparking wildly, flickering lights, steam filling the room, intense atmosphere. Elara says with fear and urgency: "यो धेरै शक्तिशाली छ… हामीले केही उपाय खोज्नै पर्छ!" Dialogue must not be cut off. Transition: slow zoom into heart glow, dissolve to next scene.'
    },

    {
      image: './images/img9.png',
      prompt: 'Cinematic wide shot of an ancient floating island with a ruined observatory, mist drifting, moss-covered gears slowly turning. Calm but mysterious tone. Kiran speaks softly: "हामी सही ठाउँमा आइपुग्यौं…" Ensure full dialogue. Transition: gentle fade-in to next scene with ambient wind.'
    },

    {
      image: './images/img10.png',
      prompt: 'Overhead cinematic view of observatory traps activating, massive rotating gears, glowing heart at the center. Energy intensifies. Narration or voice says: "हरेक आँधीले… यसलाई अझ बलियो बनाउँछ।" Ensure complete delivery. Transition: mechanical rotation wipes into next scene.'
    },

    {
      image: './images/img11.png',
      prompt: 'Extreme close-up of climactic synchronization between heart, lightning, and golden sparks, high emotional intensity. Elara says with determination: "हामीले यसलाई विश्वास गर्नुपर्छ… र एकअर्कालाई पनि।" Dialogue must fully complete. Transition: bright golden flash fading into calm light.'
    },

    {
      image: './images/img12.png',
      prompt: 'Wide cinematic frame of storm clearing, sunlight breaking through clouds, floating islands becoming calm and peaceful. No dialogue. Transition: slow cinematic crossfade into warm tones.'
    },

    {
      image: './images/img13.png',
      prompt: 'Peaceful workshop interior, clockwork heart resting on table under warm lamplight, calm atmosphere. Elara speaks gently: "केही शक्तिहरू नियन्त्रण गर्न होइन, मार्गदर्शन गर्नका लागि हुन्छन्।" Ensure full dialogue is spoken. Transition: fade to golden sunset light.'
    },

    {
      image: './images/img14.png',
      prompt: 'Epic aerial pullback shot over Gearhold at sunset, airships gliding through golden skies, majestic cinematic ending. No dialogue. Transition: slow fade to black with soft orchestral music ending.'
    }
  ];

  const videoOutputs = [];

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    const imagePath = path.resolve(__dirname, task.image);

    if (!fs.existsSync(imagePath)) {
      console.warn(`Warning: Image not found: ${imagePath}. Skipping task ${i + 1}.`);
      continue;
    }

    const outputName = `clip_${i + 1}.mp4`;
    console.log(`--- Processing Task ${i + 1}/${tasks.length} ---`);

    let success = false;
    let retryCount = 0;
    const maxRetries = accounts.length;

    while (!success && retryCount < maxRetries) {
      const currentAuth = accounts[currentAccountIndex];
      console.log(`Using account: ${path.basename(currentAuth)}`);

      try {
        const videoPath = await generateVideoFromImage(imagePath, task.prompt, outputName, currentAuth);
        videoOutputs.push(videoPath);
        success = true;
      } catch (err) {
        if (err instanceof RateLimitError) {
          console.log(`Account ${path.basename(currentAuth)} is rate limited. Switching to next account...`);
          currentAccountIndex = (currentAccountIndex + 1) % accounts.length;
          retryCount++;
          if (retryCount < maxRetries) {
            console.log(`Retrying task ${i + 1} with next account...`);
          } else {
            console.error('All available accounts have reached their usage limits. Stopping pipeline.');
            break;
          }
        } else {
          console.error(`Error processing task ${i + 1}: ${err.message}`);
          break; // Stop on non-rate-limit errors
        }
      }
    }

    if (retryCount >= maxRetries && !success) {
      break; // Exit main task loop if we ran out of accounts
    }
  }

  if (videoOutputs.length > 0) {
    const finalOutput = path.join(__dirname, 'outputs', 'final_merged_video.mp4');
    console.log('--- Merging all generated clips ---');
    try {
      await mergeVideos(videoOutputs, finalOutput);
      console.log(`Pipeline completed! Final video: ${finalOutput}`);
    } catch (err) {
      console.error(`Error during final merge: ${err.message}`);
    }
  } else {
    console.log('No videos were generated to merge.');
  }
}

// Ensure the outputs directory exists
if (!fs.existsSync(path.join(__dirname, 'outputs'))) {
  fs.mkdirSync(path.join(__dirname, 'outputs'));
}

runPipeline();

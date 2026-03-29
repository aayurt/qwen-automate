const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

/**
 * Merges a list of video files into a single video file.
 * @param {string[]} videoPaths - List of absolute paths to video files.
 * @param {string} outputPath - Path to the final merged video file.
 */
function mergeVideos(videoPaths, outputPath) {
  return new Promise((resolve, reject) => {
    if (videoPaths.length === 0) {
      return reject(new Error('No videos to merge.'));
    }

    const command = ffmpeg();

    // Input each video into the command
    videoPaths.forEach((videoPath) => {
      if (fs.existsSync(videoPath)) {
        command.input(videoPath);
      } else {
        console.warn(`Warning: Video file not found: ${videoPath}. Skipping.`);
      }
    });

    console.log(`Merging ${videoPaths.length} videos into ${outputPath}...`);

    command
      .on('error', (err) => {
        console.error('An error occurred during video merging: ' + err.message);
        reject(err);
      })
      .on('end', () => {
        console.log('Merging finished successfully!');
        resolve(outputPath);
      })
      .mergeToFile(outputPath, path.dirname(outputPath));
  });
}

// Example usage
if (require.main === module) {
  const args = process.argv.slice(2);
  const out = args[0] || 'merged_output.mp4';
  const inputs = args.slice(1);
  
  if (inputs.length > 0) {
    mergeVideos(inputs, out);
  } else {
    console.log('Usage: node merge_videos.js <output_name> <video1> <video2> ...');
    console.log('Please provide at least one video to merge.');
  }
}

module.exports = { mergeVideos };

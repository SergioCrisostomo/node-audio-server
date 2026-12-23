const spawn = require("./spawn");
const { digitsInName } = require("../defaults");

const mp4ToSegmentedMp4 = (inputPath, options) => {
  const inputBasename = inputPath.slice(0, -4);
  const { segmentTime, duration } = options;

  const segmentIndex = segmentTime !== Infinity ? `%0${digitsInName}d` : "000";
  const outputFileName = `${inputBasename}_${segmentIndex}.mp4`;

  // Each chunk is written as a self-contained fragmented MP4 (init + fragments
  // of at most 10 s, timestamps from 0), ready for MSE. This replaces the MP4Box step.
  const fragmentFlags = "+empty_moov+default_base_moof+frag_keyframe";
  const fragmentDuration = "10000000"; // microseconds
  const args = [
    ["-i", inputPath],
    ["-c", "copy"],
    segmentTime !== Infinity
      ? [
          ["-f", "segment", "-segment_time", segmentTime],
          ["-reset_timestamps", "1", "-segment_format", "mp4"],
          [
            "-segment_format_options",
            `movflags=${fragmentFlags}:frag_duration=${fragmentDuration}`,
          ],
        ].flat()
      : ["-movflags", fragmentFlags, "-frag_duration", fragmentDuration],
    outputFileName,
  ]
    .filter(Boolean)
    .flat();

  return spawn(["ffmpeg", args])
    .then(() => {
      return [...Array(options.numberOfChunks)].map(
        (_, i) => `${inputBasename}_${("00" + i).slice(-3)}.mp4`
      );
    })
    .catch((err) => console.log("Error segmenting mp4 files", err));
};

module.exports = mp4ToSegmentedMp4;

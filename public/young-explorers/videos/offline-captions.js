;(() => {
  const captions = {
    'quiet-water-simulation-captions.vtt': `WEBVTT

00:00:00.000 --> 00:00:01.000
[Soft simulated underwater ambience]

00:00:01.000 --> 00:00:05.100
[Simulated vessel-engine and propeller noise masks faint sounds]

00:00:05.100 --> 00:00:10.000
[Quieter simulated water ambience; illustrative echolocation clicks and softer returning echoes]`,
    'healthy-salmon-food-web-captions.vtt': `WEBVTT

00:00:00.000 --> 00:00:02.000
How does salmon help keep an orca healthy?

00:00:02.000 --> 00:00:07.500
Healthy, cool streams give salmon eggs and young salmon food and shelter.

00:00:07.500 --> 00:00:13.000
Young salmon travel to the ocean, where they grow into Chinook.

00:00:13.000 --> 00:00:18.500
In the ocean food web, smaller animals feed Chinook, and Chinook carry that energy onward.

00:00:18.500 --> 00:00:23.000
Southern Resident killer whales rely heavily on Chinook for food.

00:00:23.000 --> 00:00:26.000
Protecting clean, connected salmon habitat helps both salmon and orcas.`,
    'clean-water-actions-captions.vtt': `WEBVTT

00:00:00.000 --> 00:00:04.800
Clean water matters to orcas, even though orcas live in the ocean.

00:00:04.800 --> 00:00:10.500
Rain can wash litter, oil, and chemicals into streams.

00:00:10.500 --> 00:00:16.000
Pollution can harm salmon habitat and move through the food web.

00:00:16.000 --> 00:00:21.200
Southern Resident orcas rely heavily on Chinook salmon.

00:00:21.200 --> 00:00:28.400
When salmon habitat is cleaner and healthier, more salmon have a chance to grow and return, giving orcas more opportunities to find food.

00:00:28.400 --> 00:00:36.000
With an adult, keep litter out of drains, use less water, and turn off unused lights and screens. Never unplug essential appliances.`,
  }

  document.querySelectorAll('track[data-caption-src]').forEach((track) => {
    const source = track.dataset.captionSrc
    if (window.location.protocol !== 'file:') {
      track.src = source
      return
    }

    const filename = source.split('/').pop()
    track.src = URL.createObjectURL(
      new Blob([captions[filename]], { type: 'text/vtt' })
    )
  })
})()

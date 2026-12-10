# Third-party notices

Carousel's animations are ported from the projects below. Each is used under the MIT License.

| Code in Carousel | Ported from | Copyright |
| --- | --- | --- |
| `src/transitions/shaders.generated.ts` (screen transitions) | [skwd-paper](https://github.com/liixini/skwd-paper), `crates/paper-shaders` | (c) 2025-2026 liixini |
| `public/transitions/studio-environment.bin` (Studio lighting) | [skwd-paper](https://github.com/liixini/skwd-paper), `studio/environment.rgba` | (c) 2025-2026 liixini |
| `src/effects/cardEffects.ts` (card effects) | [skwd-wall](https://github.com/liixini/skwd-wall), `shaders/item.wgsl` | (c) 2025-2026 liixini |
| `src/effects/sandySwap.ts` (Sandy swap styles) | [skwd-wall](https://github.com/liixini/skwd-wall), `shaders/sandy.wgsl` | (c) 2025-2026 liixini |

skwd-paper's Studio transitions (Photo cutout, Slat turn, Crop relay, Sunlit arcade, Paper heart)
include code derived from [three.js](https://github.com/mrdoob/three.js), copyright (c) 2010-2025
three.js authors.

Several of skwd-paper's classic transitions, such as Crosswarp, Morph and Circle crop, are
adaptations of [gl-transitions](https://github.com/gl-transitions/gl-transitions), copyright (c)
2017-present gl-transitions contributors.

`scripts/gen-transition-shaders.cjs` regenerates the transition shaders from a skwd-paper checkout.

## MIT License

The license text below applies to each project above, with the copyright line of that project.

```
MIT License

Copyright (c) 2025-2026 liixini

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

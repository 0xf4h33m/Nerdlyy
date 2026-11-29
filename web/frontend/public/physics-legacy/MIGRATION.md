# Physics legacy runtime boundary

This directory is the isolated static runtime for the 139 original interactive Physics laboratories.
The current Next.js catalogue and routes own navigation, page metadata, and the outer application shell.
Each route embeds only its matching labs/<id>.html experiment from this directory.

The bundle contains only Physics pages, their shared browser-side runtime, the Physics model and lab UI
modules, the shared design stylesheet, and the local visual assets they reference. It deliberately does
not load the old navigation, authentication, cloud-sync, or AI-teacher bootstraps. Progress remains
local to the browser for this compatibility surface.

When updating a lab, edit the source snapshot under the old project and migrate the specific Physics
runtime files here; do not copy the old application root or overwrite the current Next.js source tree.

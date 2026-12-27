// Sets the order of component styles in the shipped stylesheets. Named layers set cross-layer
// priority. Within a layer, later equal-specificity rules win. Put overridden modules first — for
// example `text/recipe.css` before `code/recipe.css` and `kbd/recipe.css`, so their concrete fonts
// beat `shouldInheritFont`'s `inherit`. Inherited custom properties (for example
// `inlineFieldIndent`) ignore source order. Keep the modules of one family together, because each
// family ships as one component stylesheet. The build fails when a module with CSS is neither listed
// here nor imported by a listed module, and when a family is split.
import '../text/recipe.css.js';
import '../primitives/button/recipe.css.js';
import '../button/styles.css.js';
import '../pending-spinner/styles.css.js';
import '../primitives/field/recipe.css.js';
import '../primitives/field/group-recipe.css.js';
import '../checkbox/primitive/styles.css.js';
import '../primitives/radio/styles.css.js';
import '../icon/recipe.css.js';
import '../icon/styles.css.js';
import '../primitives/text-input/styles.css.js';
import '../primitives/text-input/recipe.css.js';
import '../combobox/primitive/styles.css.js';
import '../overlays/mobile-overlay.css.js';
import '../combobox/primitive/section-scope.css.js';
import '../primitives/select/styles.css.js';
import '../aspect-ratio/recipe.css.js';
import '../blockquote/recipe.css.js';
import '../container/recipe.css.js';
import '../code/recipe.css.js';
import '../icon-button/recipe.css.js';
import '../icon-button/styles.css.js';
import '../kbd/recipe.css.js';
import '../link/styles.css.js';
import '../loading-skeleton/styles.css.js';
import '../loading-spinner/recipe.css.js';
import '../prose/recipe.css.js';
import '../lockup/recipe.css.js';
import '../grid/recipe.css.js';
import '../scroll-fade/recipe.css.js';
import '../bleed/recipe.css.js';
import '../primitives/switch/styles.css.js';
import '../dialog/primitive/styles.css.js';

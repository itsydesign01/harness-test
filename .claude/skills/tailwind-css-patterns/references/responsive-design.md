# Tailwind CSS Responsive Design & Dark Mode

## Responsive Design Patterns

### Mobile-First Responsive Layout

```html
<div class="container mx-auto px-4">
  <!-- Hero Section -->
  <div class="flex flex-col md:flex-row items-center gap-8 py-12">
    <div class="flex-1">
      <h1 class="text-3xl md:text-5xl font-bold mb-4">
        Welcome to Our Site
      </h1>
      <p class="text-lg text-gray-600 mb-6">
        Build amazing things with Tailwind CSS
      </p>
      <button class="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700">
        Get Started
      </button>
    </div>
    <div class="flex-1">
      <img src="hero.jpg" class="w-full rounded-lg shadow-lg" />
    </div>
  </div>
</div>
```

### Responsive Grid Gallery

```html
<div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4">
  <div class="aspect-square bg-gray-200 rounded-lg overflow-hidden">
    <img src="image1.jpg" class="w-full h-full object-cover hover:scale-105 transition" />
  </div>
  <div class="aspect-square bg-gray-200 rounded-lg overflow-hidden">
    <img src="image2.jpg" class="w-full h-full object-cover hover:scale-105 transition" />
  </div>
  <!-- More items... -->
</div>
```

### Responsive Card Component

```tsx
function ProductCard({ product }: { product: Product }) {
  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden
                    sm:flex sm:max-w-2xl">
      <img
        className="h-48 w-full object-cover sm:h-auto sm:w-48"
        src={product.image}
        alt={product.name}
      />
      <div className="p-6">
        <h3 className="text-lg font-semibold text-gray-900">
          {product.name}
        </h3>
        <p className="mt-2 text-gray-600">
          {product.description}
        </p>
        <button className="mt-4 px-4 py-2 bg-indigo-600 text-white
                          rounded-lg hover:bg-indigo-700 transition">
          Add to Cart
        </button>
      </div>
    </div>
  );
}
```

---

## 테마 (이 저장소 규칙 — `dark:` 금지)

이 프로젝트는 `dark:` variant를 **쓰지 않는다**. `.claude/hooks/quality-check.js`가 `dark:` 클래스를
발견하면 exit 2로 편집을 차단한다. 테마 전환은 `@itandsy/design-system`의 `:root[data-theme]`
CSS 변수 캐스케이드가 담당하며, **같은 시맨틱 토큰 클래스가 테마에 따라 자동으로 값이 바뀐다**.

### 시맨틱 토큰만 쓴다

```tsx
// ✅ 테마 전환이 따라온다
<div className="bg-background-normal-normal text-label-normal border border-line-normal-normal">
  <h1 className="text-heading1-bold">Title</h1>
  <p className="text-body1-normal-regular text-label-alternative">Description</p>
</div>

// ❌ 금지 — dark: variant / Tailwind 기본 팔레트 / 하드코딩 hex
<div className="bg-white dark:bg-gray-900 text-[#111]">…</div>
```

- 팔레트 토큰(`--color-global-*`, `bg-global-*`)을 직접 참조하지 않는다 — 시맨틱 alias만 쓴다
- 테마 전환이 필요하면 DS의 `ThemeProvider` / `useTheme`를 쓰고, FOUC 방지는 `<head>`의 `<ThemeScript />`가 담당한다 (`classList.toggle("dark")` 방식 금지)
- spacing은 `webResponsive-*` 토큰 — CSS 변수가 뷰포트별로 바뀌므로 `sm:`/`md:`/`lg:` 접두사를 붙이지 않는다

---

## Container Queries (v4.1+)

Component that responds to its container size, not viewport:

```html
<div class="@container">
  <div class="@lg:text-xl @2xl:text-2xl">
    Text size based on container, not viewport
  </div>
</div>
```

Usage in a card component:

```html
<div class="@container w-full">
  <div class="flex flex-col @[400px]:flex-row gap-4">
    <img class="w-full @[400px]:w-32 h-32 object-cover" src="image.jpg" />
    <div>
      <h3 class="text-base @[400px]:text-lg font-bold">Title</h3>
      <p class="text-sm @[400px]:text-base">Description</p>
    </div>
  </div>
</div>
```

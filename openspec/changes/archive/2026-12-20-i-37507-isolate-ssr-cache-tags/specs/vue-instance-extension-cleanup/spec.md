# Spec Delta

## MODIFIED Requirements

### Requirement: Scoped Vue extensions are removed
After consumer migration, production code MUST NOT install or access the scoped custom service extensions through `Vue.prototype`, a Vue public/root instance, private component fields, or root component options. The inventory MUST reject `$cacheTags` and retain the existing scoped `$ssrContext.output.cacheTags` exceptions.

#### Scenario: Vue extension inventory is checked
- **WHEN** production source and active Vue type augmentations are inspected
- **THEN** `$additionalContent`, `$bus`, `$config`, component-facing `$storyblokClient`, `$device`, `$ssrRequestContext`, `$extendedHead`, `_additionalContentRoot`, and `_additionalContent` are absent

#### Scenario: Cache-tag exception is checked
- **WHEN** the same inventory encounters `$cacheTags`
- **THEN** the check fails and reports the prohibited access

<template>
  <div class="hashtag-field">
    <div class="comp_hashtag" :class="{ 'is-disabled': disabled }" @click="focusTagInput">
      <span v-for="tag in tags" :key="tag.value" class="tag-chip">
        <span class="tag">#{{ tag.value }}</span>
        <button type="button" :aria-label="`${tag.value} 태그 삭제`" :disabled="disabled" @click.stop="removeTag(tag.value)"><span aria-hidden="true">×</span></button>
      </span>
      <div class="inp">
        <input ref="input" v-model.trim="value" type="text" :placeholder="tags.length ? '태그 추가' : placeholder" aria-label="태그 입력"
          :disabled="disabled" :aria-invalid="Boolean(errorMsg)" :aria-describedby="errorMsg ? errorId : undefined"
          @input="errorMsg = ''" @keydown.space.prevent="addTagFromInput" @keydown.enter.prevent="addTagFromInput" />
      </div>
    </div>
    <p v-if="errorMsg" :id="errorId" role="alert" class="noti">{{ errorMsg }}</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, useId } from 'vue';
import type { PropType } from 'vue';
import type { HashtagInput } from '@/types/api';
import { hashtagProblem } from '@/content/writeLimits';
export default defineComponent({
  // eslint-disable-next-line
  name: 'Hashtags',
  props: {
    placeholder: { type: String, default: '태그를 입력하세요' },
    initialTags: { type: Array as PropType<string[]>, default: () => [] },
    disabled: { type: Boolean, default: false },
  },
  emits: { addHashtags: (_tags: HashtagInput[]) => true },
  setup() { return { errorId: `${useId()}-tag-error` }; },
  data() { return { value: '', errorMsg: '', tags: this.initialTags.map(value => ({ value, select: false })) }; },
  watch: { initialTags(values: string[]) { this.tags = values.map(value => ({ value, select: false })); this.value = ''; this.errorMsg = ''; } },
  methods: {
    focusTagInput() { if (!this.disabled) (this.$refs.input as HTMLInputElement).focus(); },
    emitTags() { this.$emit('addHashtags', this.tags.map(tag => ({ ...tag }))); },
    removeTag(value: string) {
      if (this.disabled) return;
      this.tags = this.tags.filter(tag => tag.value !== value);
      this.errorMsg = '';
      this.emitTags();
    },
    addTagFromInput(event: KeyboardEvent) {
      if (this.disabled || event.isComposing) return;
      if (!this.value) { this.errorMsg = ''; return; }
      if (this.tags.some(tag => tag.value === this.value)) { this.errorMsg = '중복된 단어를 입력하셨습니다.'; return; }
      if (/[~!@#$%^&*()+|<>?:{},.="':;/-]/.test(this.value)) { this.errorMsg = '특수문자는 태그로 등록할 수 없습니다.'; return; }
      const limitProblem = hashtagProblem(this.value, this.tags.length);
      if (limitProblem) { this.errorMsg = limitProblem; return; }
      this.tags.push({ value: this.value, select: false });
      this.value = '';
      this.errorMsg = '';
      this.emitTags();
    },
  },
});
</script>

<style scoped>
.hashtag-field { min-width: 0; }
.comp_hashtag { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-height: 48px; padding: 8px 12px; border-radius: var(--radius-control); background: var(--field); }
.comp_hashtag:focus-within { outline: 3px solid var(--focus); outline-offset: 2px; }
.tag-chip { display: inline-flex; align-items: center; gap: 2px; max-width: 100%; min-height: 32px; padding: 2px 4px 2px 12px; border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary); }
.tag { min-height: 0; padding: 0; background: transparent; overflow-wrap: anywhere; }
.tag-chip button { display: grid; place-items: center; flex-shrink: 0; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: transparent; font-size: var(--text-body); }
.inp { flex: 1 1 160px; min-width: 0; }
.inp input { min-height: 32px; padding: 3px 0; border: 0; border-radius: 0; background: transparent; line-height: 24px; }
.inp input:focus-visible { outline: 0; }
.noti { margin-top: 8px; color: var(--danger); font-size: var(--text-footnote); line-height: 1.5; }
.is-disabled { opacity: .6; }
</style>

<template>
  <div class="search-bar question-search">
    <select aria-label="검색 기준" class="question-search-condition" name="condition" v-model="searchCondition">
      <option selected value="title">제목</option>
      <option value="content">내용</option>
    </select>
    <span class="search-field"><AppIcon name="search" :size="20" /><input
      type="text"
      v-model="conditionValue"
      placeholder="질문 검색"
      aria-label="질문 검색어" class="question-search-content"
      @keyup.enter="submitSearch"
    /></span>
    <button class="button button-primary" type="submit" @click="submitSearch">검색</button>
  </div>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import AppIcon from '@/components/common/AppIcon.vue';
export default defineComponent({
  components: { AppIcon },
  data(){
    return{
      searchCondition:"title",
      conditionValue:"",
    }
  },
  methods:{
    submitSearch(){
      this.$router.push({path: '/question',
        query:{
        orderBy:this.$route.query.orderBy,
          hashtags:this.$route.query.hashtags,
          title:this.searchCondition === "title" ? this.conditionValue : "",
          content:this.searchCondition === "content" ? this.conditionValue : "",
      }})
    }
  }
});
</script>

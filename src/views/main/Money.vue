<script setup>
import {ref, onMounted, computed} from "vue";
import {Search, Delete} from "@element-plus/icons-vue";
import {get_money_pages, search_money, export_money, delete_all_money} from "@/apis/money.js";
import {showMessage} from "@/utils/message.js";
import {formatDate} from "@/utils/time.js";

import { useI18n } from 'vue-i18n'

const { t } = useI18n()

import excel_icon from '@/assets/image/excel.jpg'

const searchText = ref('')
const start = ref('')
const end = ref('')
const code = ref('all')
const currentPage = ref(1);
const limit = ref(100);
const count = ref(0);
const currentPageData = ref([])
const searchTotal = ref(0)

const searchDialog = ref(false)
const searchResult = ref([])
const isSearching = ref(false)
const searchCurrentPage = ref(1)
const searchPageSize = ref(28)
const excel_exporting = ref(false);

const excel_text = ref('Export Excel');

const clearDialog = ref(false);
const clearFinalDialog = ref(false);
const clearing = ref(false);


onMounted(() => {
  get_money_pages(0, limit.value).then(res => {
    currentPageData.value = res.data.data;
    count.value = res.data.total;
  }).catch(err => {
    showMessage('error', 'get data failed:' + err)
  })
})

// 构造搜索请求体（服务端分页：skip/limit）
const buildSearchData = (skip) => {
  let range = []
  if (start.value !== '' && end.value !== '') {
    range = [start.value, end.value]
  }
  return {
    q: searchText.value.trim(),
    code: code.value,
    date_range: range,
    skip: skip,
    limit: searchPageSize.value
  }
}

// 拉取搜索结果的某一页（服务端分页，避免一次性载入全部匹配行导致卡死/OOM）
const fetchSearchPage = (page) => {
  isSearching.value = true;
  const skip = (page - 1) * searchPageSize.value;
  search_money(buildSearchData(skip)).then(res => {
    searchResult.value = res.data.data;
    searchTotal.value = res.data.total;
    searchCurrentPage.value = page;
    isSearching.value = false;
  }).catch(err => {
    isSearching.value = false;
    showMessage('error', 'Searching failed:' + err)
  })
}

const tableHeight = computed(() => {
  return window.innerHeight - 110;
})

const fetchItems = (page) => {
  const skip = (page - 1) * limit.value;
  get_money_pages(skip, limit.value).then(res => {
    currentPageData.value = res.data.data;
    count.value = res.data.total;
  }).catch(err => {
    showMessage('error', 'get data failed:' + err)
  })
};

const handlePageChange = (page) => {
  currentPage.value = page;
  fetchItems(page);
};

const handleSearchPageChange = (page) => {
  fetchSearchPage(page);
};

const handleSearch = () => {
  // 每次重新搜索都回到第一页，避免停留在旧页码导致空白
  searchDialog.value = true;
  fetchSearchPage(1);
}

const handleClearAll = () => {
  clearing.value = true;
  delete_all_money().then(() => {
    showMessage('success', t('message.clear_success'));
    clearFinalDialog.value = false;
    clearDialog.value = false;
    currentPageData.value = [];
    count.value = 0;
    currentPage.value = 1;
    searchResult.value = [];
    searchTotal.value = 0;
    searchDialog.value = false;
  }).catch(err => {
    showMessage('error', 'Clear failed:' + err)
  }).finally(() => {
    clearing.value = false;
  })
}

const exportToExcel = () => {
  excel_exporting.value = true;
  excel_text.value = 'Exporting...';
  let range = []
  if (start.value !== '' && end.value !== '') {
    range = [start.value, end.value]
  }

  let data = {
    q: searchText.value.trim(),
    code: code.value,
    date_range: range
  }

  export_money(data).then(res => {
    showMessage('success', res.data.detail + ' ' + 'File path: ' + res.data.file_path);
    excel_exporting.value = false;
    excel_text.value = 'Export Excel';
  }).catch(err => {
    isSearching.value = false;
    showMessage('error', 'Exporting failed:' + err)
    excel_exporting.value = false;
    excel_text.value = 'Export Excel';
  })
}

</script>


<template>
  <div class="container">
    <div class="header">
      <div class="header-left">
        <h3>{{$t('message.history')}}</h3>
      </div>
      <div class="header-right">
        <div class="search-container">
          <el-input
              v-model="searchText"
              :placeholder="$t('message.search')"
              class="input-with-select"
              size="large"

          >
            <template #prepend>
              <el-date-picker
                  v-model="start"
                  type="datetime"
                  size="small"
                  :placeholder="$t('message.start')"
                  style="width: 180px;margin:0;"
                  value-format="YYYY-MM-DD HH:mm:ss"
              />
              <el-date-picker
                  v-model="end"
                  type="datetime"
                  size="small"
                  :placeholder="$t('message.stop')"
                  style="width: 180px;margin-left:8px;"
                  value-format="YYYY-MM-DD HH:mm:ss"
              />
              <el-select style="margin-left: 15px; width: 120px" v-model="code" size="large" placeholder="CodeCode">
                <el-option label="all" value="all"/>
                <el-option label="1" value="1"/>
                <el-option label="0" value="0"/>
              </el-select>
            </template>
            <template #append>
              <el-button :icon="Search" @click="handleSearch"/>
            </template>
          </el-input>
        </div>
        <el-button type="danger" :icon="Delete" style="margin-left: 10px; flex-shrink: 0;"
                   @click="clearDialog = true">
          {{ $t('message.clear_history') }}
        </el-button>
        <div class="function-area">
          <div>
            <el-text type="primary" truncated :title="count">{{$t('message.record_count')}}: {{ count }}</el-text>
          </div>
        </div>
      </div>
    </div>
    <div class="content">
      <el-table :data="currentPageData" border style="width: 100%;font-size:18px;" :height="tableHeight">
        <el-table-column prop="create_at" :label="$t('message.datetime')" width="300" fixed="left" align="center">
          <template #default="scope">
            {{ formatDate(scope.row.create_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="money_flag" :label="$t('message.bizhong')" width="120" fixed="left" align="center"/>
        <el-table-column prop="valuta" :label="$t('message.bizhi')" width="120" fixed="left" align="center"/>
        <el-table-column prop="ver" :label="$t('message.version')" width="120" fixed="left" align="center"/>
        <el-table-column prop="tf_flag" :label="$t('message.code')" width="120" fixed="left" align="center"/>
        <el-table-column prop="machine_number" :label="$t('message.machine_num')" align="center"/>
        <el-table-column prop="sno" :label="$t('message.mno')" width="180" align="center"/>
        <el-table-column fixed="right" prop="image_data" :label="$t('message.mnoImg')" width="300" align="center">
          <template #default="scope">
            <img :src="scope.row.image_src" alt="冠字号码图像" style="height: 40px;">
          </template>
        </el-table-column>
      </el-table>
    </div>
    <div style="margin-top: 20px; display: flex; justify-content: center;align-items: center;width: 100%;">
      <el-pagination
          background
          layout="prev, pager, next"
          :total="count"
          prev-text="<<"
          next-text=">>"
          :current-page="currentPage"
          :page-size="limit"
          @current-change="handlePageChange"
      />
    </div>
  </div>

  <el-dialog v-model="searchDialog" title="" width="80%">
    <div style="width: 100%">
      <div v-if="!isSearching">
        <div style="margin-bottom: 20px;">
          <div style="display: flex; align-items: center;">
            <div style="display: flex; background-color: seagreen; padding: 3px; border-radius: 3px; margin-right: 10px;">
              <el-image :src="excel_icon" style="width: 30px; height: 30px; margin-right: 5px"></el-image>
              <el-button type="success" :disabled="excel_exporting" @click="exportToExcel()">{{excel_text}}</el-button>
            </div>
            <div style="">
              <el-tag type="success" style="margin-left: 10px" size="large">{{ searchTotal }} searched items</el-tag>
            </div>
          </div>
        </div>
        <div>
          <el-table :data="searchResult" border style="width: 100%" :height="400">
            <el-table-column prop="create_at" :label="$t('message.datetime')" width="180" fixed="left" align="center">
              <template #default="scope">
                {{ formatDate(scope.row.create_at) }}
              </template>
            </el-table-column>
            <el-table-column prop="money_flag" :label="$t('message.bizhong')" width="90" fixed="left" align="center"/>
            <el-table-column prop="valuta" :label="$t('message.bizhi')" width="90" fixed="left" align="center"/>
            <el-table-column prop="ver" :label="$t('message.version')" width="80" fixed="left" align="center"/>
            <el-table-column prop="tf_flag" :label="$t('message.code')" width="80" fixed="left" align="center"/>
            <el-table-column prop="machine_number" :label="$t('message.machine_num')" align="center"/>
            <el-table-column prop="sno" :label="$t('message.mno')" width="180" align="center"/>
            <el-table-column fixed="right" prop="image_data" :label="$t('message.mnoImg')" width="300" align="center">
              <template #default="scope">
                <img :src="scope.row.image_src" alt="冠字号码图像" style="height: 40px;">
              </template>
            </el-table-column>
          </el-table>
        </div>
        <div style="margin-top: 20px;display: flex; justify-content: center;align-items: center;width: 100%;">
          <el-pagination
              @current-change="handleSearchPageChange"
              :page-size="searchPageSize"
              :total="searchTotal"
              background
              layout="prev, pager, next"
              prev-text="<<"
              next-text=">>"
              :current-page="searchCurrentPage"
          />
        </div>
      </div>
      <div v-else style="margin-top: 20px; display: flex; justify-content: center;align-items: center;width: 100%;">
        Searching......
      </div>
    </div>
  </el-dialog>

  <!-- 一次确认 -->
  <el-dialog v-model="clearDialog" :title="$t('message.clear_first_title')" width="420px">
    <span>{{ $t('message.clear_first_msg') }}</span>
    <template #footer>
      <el-button @click="clearDialog = false">{{ $t('message.cancel') }}</el-button>
      <el-button type="danger" @click="clearFinalDialog = true">{{ $t('message.confirm_delete') }}</el-button>
    </template>
  </el-dialog>

  <!-- 二次确认 -->
  <el-dialog v-model="clearFinalDialog" :title="$t('message.clear_second_title')" width="420px" append-to-body>
    <span>{{ $t('message.clear_second_msg') }}</span>
    <template #footer>
      <el-button @click="clearFinalDialog = false">{{ $t('message.cancel') }}</el-button>
      <el-button type="danger" :loading="clearing" @click="handleClearAll">{{ $t('message.start_delete') }}</el-button>
    </template>
  </el-dialog>

</template>

<style scoped>
.container {
  height: 100%;
  width: 100%;
}

.header {
  height: 50px;
  border: 1px solid #e9e9ea;
  margin-bottom: 10px;
  margin-top: 10px;
  display: flex;
  padding: 0 10px;
  align-items: center;
  border-radius: 10px;
}

.header-left {
  height: 100%;
  width: 140px;
  display: flex;
  align-items: center;
}

.header-right {
  height: 100%;
  flex: 1;
  display: flex;
  align-items: center;
}

.search-container {
  display: flex;
  align-items: center;
  height: 100%;
  flex: 1;
  padding: 0 15px;
}

.function-area {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 200px;
  height: 100%;
}

.content {
  width: calc(100vw - 86px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  border-radius: 10px;
  height: calc(100vh - 140px);
}

.input-with-select .el-input-group__prepend {
  background-color: var(--el-fill-color-blank);
}

</style>

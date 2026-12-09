<script setup>
import {reactive, ref, onMounted} from 'vue'
import {ElMessageBox} from 'element-plus'
import {get_setting, update_setting, get_ports} from "@/apis/settings.js";
import {delete_all_money} from "@/apis/money.js";
import {useSettingStore} from "@/stores/settings.js";
import {useWebSocketStore} from "@/stores/websocket.js";
import {showMessage} from "@/utils/message.js";
import {useI18n} from 'vue-i18n'
import pkg from '@root/package.json'

const { t } = useI18n()
const appVersion = pkg.version

const formRef = ref(null)
const store = useSettingStore();
const wsStore = useWebSocketStore();

const clearing = ref(false)



const Ports = ref(
    [],
)

const ByteSize = ref(
    [5, 6, 7, 8],
)

const Parity = ref(
    ['N', 'E', 'O', 'M', 'S'],
)

const StopBits = ref(
    [1, 1.5, 2],
)

const boteRates = ref(
    [384000],
)


// do not use same name with ref
const form = reactive({
  port: '',
  baudrate: 384000,
  bytesize: 8,
  parity: 'N',
  stopbits: 1,
  timeout: 1.0,
  xonxoff: false,
  rtscts: false,
  dsrdtr: false,
})


const rules = reactive({
  port: [
    {required: true, message: t('message.port') + ' required', trigger: 'blur'}
  ],
})


onMounted(() => {
  get_setting().then((res) => {
    store.setItem(res.data)
    form.port = res.data.port
    form.baudrate = res.data.baudrate
    form.bytesize = res.data.bytesize
    form.parity = res.data.parity
    form.stopbits = res.data.stopbits
    form.timeout = res.data.timeout
    form.xonxoff = res.data.xonxoff
    form.rtscts = res.data.rtscts
    form.dsrdtr = res.data.dsrdtr
  }).catch((err) => {
    showMessage('error', err)
  })

  get_ports().then((res) => {
    Ports.value = res.data
  }).catch((err) => {
    showMessage('error', err)
  })
})


const updateConfig = (FormEl) => {
  FormEl.validate(valid => {
    if (!valid) {
      return false
    }

    update_setting(form).then((res) => {
      store.setItem(res.data)
      showMessage('success', t('message.save_setting') + ' OK')
    }).catch((err) => {
      showMessage('error', err)
    })
  })

}

const handleClearAll = () => {
  ElMessageBox.confirm(
      t('message.clear_first_msg'),
      t('message.clear_first_title'),
      {
        confirmButtonText: t('message.confirm_delete'),
        cancelButtonText: t('message.cancel'),
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
  ).then(() => {
    clearing.value = true
    delete_all_money().then((res) => {
      // 同步清空主页面内存中的实时数据
      wsStore.data = []
      wsStore.count = 0
      showMessage('success', `${t('message.clear_success')} (${res.data.deleted_count ?? 0})`)
    }).catch((err) => {
      showMessage('error', err)
    }).finally(() => {
      clearing.value = false
    })
  }).catch(() => {})
}
</script>

<template>
  <div class="container">
    <div class="setting-box">
      <el-form :model="form" label-width="100" ref="formRef" :rules="rules" style="width: 100%;">
        <el-form-item :label="$t('message.port')" prop="port">
          <el-select v-model="form.port" placeholder="">
            <el-option v-for="item in Ports" :label="item.Desc" :value="item.Port" :key="item.Port"/>
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('message.btl')" prop="baudrate">
          <el-select v-model="form.baudrate" placeholder="">
            <el-option v-for="item in boteRates" :label="item" :value="item" :key="item"/>
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('message.sjw')" prop="bytesize">
          <el-select v-model="form.bytesize" placeholder="">
            <el-option v-for="item in ByteSize" :label="item" :value="item" :key="item"/>
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('message.jyw')" prop="parity">
          <el-select v-model="form.parity" placeholder="">
            <el-option v-for="item in Parity" :label="item" :value="item" :key="item"/>
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('message.tzw')" prop="stopbits">
          <el-select v-model="form.stopbits" placeholder="">
            <el-option v-for="item in StopBits" :label="item" :value="item" :key="item"/>
          </el-select>
        </el-form-item>
        <el-form-item :label="$t('message.csz')" prop="timeout">
          <el-input-number v-model="form.timeout" :precision="2" :step="0.1" :max="10"/>
        </el-form-item>

<!--        <el-form-item label="软流控" prop="xonxoff">-->
<!--          <el-switch v-model="form.xonxoff"/>-->
<!--        </el-form-item>-->

<!--        <el-form-item label="硬RTS" prop="rtscts">-->
<!--          <el-switch v-model="form.rtscts"/>-->
<!--        </el-form-item>-->

<!--        <el-form-item label="硬DTR" prop="dsrdtr">-->
<!--          <el-switch v-model="form.dsrdtr"/>-->
<!--        </el-form-item>-->

        <el-form-item>
          <el-button type="primary" round style="width: 100%" size="large" @click="updateConfig(formRef)">
            {{$t('message.save_setting')}}
          </el-button>
        </el-form-item>

      </el-form>

      <el-divider />

      <div class="danger-box">
        <div class="danger-title">{{$t('message.danger_zone')}}</div>
        <div class="danger-desc">{{$t('message.danger_zone_desc')}}</div>
        <el-button
            type="danger"
            round
            plain
            :loading="clearing"
            style="width: 100%"
            size="large"
            @click="handleClearAll">
          {{$t('message.clear_history')}}
        </el-button>
      </div>

      <div class="version-box">
        {{$t('message.version')}} v{{ appVersion }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.container {
  height: 100%;
  padding: 20px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.setting-box {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid lightgray;
  border-radius: 10px;
  padding: 20px;
}

.danger-box {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border: 1px dashed #f56c6c;
  border-radius: 8px;
  background: #fef0f0;
}

.danger-title {
  font-size: 16px;
  font-weight: bold;
  color: #f56c6c;
}

.danger-desc {
  font-size: 13px;
  color: #909399;
  margin-bottom: 4px;
}

.version-box {
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 8px;
}


</style>


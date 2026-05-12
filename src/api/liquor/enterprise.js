import request from '@/utils/request'

// 查询企业信息列表
export function listEnterprise(query) {
  return request({
    url: '/liquor/enterprise/list',
    method: 'get',
    params: query
  })
}

// 查询企业信息详细
export function getEnterprise(enterpriseId) {
  return request({
    url: '/liquor/enterprise/' + enterpriseId,
    method: 'get'
  })
}

// 新增企业信息
export function addEnterprise(data) {
  return request({
    url: '/liquor/enterprise',
    method: 'post',
    data: data
  })
}

// 修改企业信息
export function updateEnterprise(data) {
  return request({
    url: '/liquor/enterprise',
    method: 'put',
    data: data
  })
}

// 删除企业信息
export function delEnterprise(enterpriseIds) {
  return request({
    url: '/liquor/enterprise/' + enterpriseIds,
    method: 'delete'
  })
}

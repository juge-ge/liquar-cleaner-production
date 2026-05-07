package com.ruoyi.system.service;

import java.util.List;
import com.ruoyi.system.domain.BusEnterpriseInfo;

/**
 * 企业信息Service接口
 * 
 * @author ruoyi
 * @date 2026-05-07
 */
public interface IBusEnterpriseInfoService 
{
    /**
     * 查询企业信息
     * 
     * @param enterpriseId 企业信息主键
     * @return 企业信息
     */
    public BusEnterpriseInfo selectBusEnterpriseInfoByEnterpriseId(Long enterpriseId);

    /**
     * 查询企业信息列表
     * 
     * @param busEnterpriseInfo 企业信息
     * @return 企业信息集合
     */
    public List<BusEnterpriseInfo> selectBusEnterpriseInfoList(BusEnterpriseInfo busEnterpriseInfo);

    /**
     * 新增企业信息
     * 
     * @param busEnterpriseInfo 企业信息
     * @return 结果
     */
    public int insertBusEnterpriseInfo(BusEnterpriseInfo busEnterpriseInfo);

    /**
     * 修改企业信息
     * 
     * @param busEnterpriseInfo 企业信息
     * @return 结果
     */
    public int updateBusEnterpriseInfo(BusEnterpriseInfo busEnterpriseInfo);

    /**
     * 批量删除企业信息
     * 
     * @param enterpriseIds 需要删除的企业信息主键集合
     * @return 结果
     */
    public int deleteBusEnterpriseInfoByEnterpriseIds(Long[] enterpriseIds);

    /**
     * 删除企业信息信息
     * 
     * @param enterpriseId 企业信息主键
     * @return 结果
     */
    public int deleteBusEnterpriseInfoByEnterpriseId(Long enterpriseId);
}

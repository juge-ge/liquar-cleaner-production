package com.ruoyi.system.service.impl;

import java.util.List;
import com.ruoyi.common.utils.DateUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.ruoyi.system.mapper.BusEnterpriseInfoMapper;
import com.ruoyi.system.domain.BusEnterpriseInfo;
import com.ruoyi.system.service.IBusEnterpriseInfoService;

/**
 * 企业信息Service业务层处理
 * 
 * @author ruoyi
 * @date 2026-05-07
 */
@Service
public class BusEnterpriseInfoServiceImpl implements IBusEnterpriseInfoService 
{
    @Autowired
    private BusEnterpriseInfoMapper busEnterpriseInfoMapper;

    /**
     * 查询企业信息
     * 
     * @param enterpriseId 企业信息主键
     * @return 企业信息
     */
    @Override
    public BusEnterpriseInfo selectBusEnterpriseInfoByEnterpriseId(Long enterpriseId)
    {
        return busEnterpriseInfoMapper.selectBusEnterpriseInfoByEnterpriseId(enterpriseId);
    }

    /**
     * 查询企业信息列表
     * 
     * @param busEnterpriseInfo 企业信息
     * @return 企业信息
     */
    @Override
    public List<BusEnterpriseInfo> selectBusEnterpriseInfoList(BusEnterpriseInfo busEnterpriseInfo)
    {
        return busEnterpriseInfoMapper.selectBusEnterpriseInfoList(busEnterpriseInfo);
    }

    /**
     * 新增企业信息
     * 
     * @param busEnterpriseInfo 企业信息
     * @return 结果
     */
    @Override
    public int insertBusEnterpriseInfo(BusEnterpriseInfo busEnterpriseInfo)
    {
        busEnterpriseInfo.setCreateTime(DateUtils.getNowDate());
        return busEnterpriseInfoMapper.insertBusEnterpriseInfo(busEnterpriseInfo);
    }

    /**
     * 修改企业信息
     * 
     * @param busEnterpriseInfo 企业信息
     * @return 结果
     */
    @Override
    public int updateBusEnterpriseInfo(BusEnterpriseInfo busEnterpriseInfo)
    {
        busEnterpriseInfo.setUpdateTime(DateUtils.getNowDate());
        return busEnterpriseInfoMapper.updateBusEnterpriseInfo(busEnterpriseInfo);
    }

    /**
     * 批量删除企业信息
     * 
     * @param enterpriseIds 需要删除的企业信息主键
     * @return 结果
     */
    @Override
    public int deleteBusEnterpriseInfoByEnterpriseIds(Long[] enterpriseIds)
    {
        return busEnterpriseInfoMapper.deleteBusEnterpriseInfoByEnterpriseIds(enterpriseIds);
    }

    /**
     * 删除企业信息信息
     * 
     * @param enterpriseId 企业信息主键
     * @return 结果
     */
    @Override
    public int deleteBusEnterpriseInfoByEnterpriseId(Long enterpriseId)
    {
        return busEnterpriseInfoMapper.deleteBusEnterpriseInfoByEnterpriseId(enterpriseId);
    }
}

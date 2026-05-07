package com.ruoyi.system.domain;

import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;
import com.ruoyi.common.annotation.Excel;
import com.ruoyi.common.core.domain.BaseEntity;

/**
 * 企业信息对象 bus_enterprise_info
 * 
 * @author ruoyi
 * @date 2026-05-07
 */
public class BusEnterpriseInfo extends BaseEntity
{
    private static final long serialVersionUID = 1L;

    /** 企业ID */
    private Long enterpriseId;

    /** 企业名称 */
    @Excel(name = "企业名称")
    private String enterpriseName;

    /** 统一社会信用代码 */
    @Excel(name = "统一社会信用代码")
    private String creditCode;

    /** 所属地市 */
    @Excel(name = "所属地市")
    private String city;

    /** 所属区县 */
    @Excel(name = "所属区县")
    private String county;

    /** 企业性质 */
    @Excel(name = "企业性质")
    private String enterpriseNature;

    /** 法人代表 */
    @Excel(name = "法人代表")
    private String legalPerson;

    /** 所属行业 */
    @Excel(name = "所属行业")
    private String industry;

    /** 主要产品 */
    @Excel(name = "主要产品")
    private String mainProducts;

    /** 通讯地址 */
    @Excel(name = "通讯地址")
    private String address;

    /** 删除标志（0代表存在 2代表删除） */
    private String delFlag;

    public void setEnterpriseId(Long enterpriseId) 
    {
        this.enterpriseId = enterpriseId;
    }

    public Long getEnterpriseId() 
    {
        return enterpriseId;
    }

    public void setEnterpriseName(String enterpriseName) 
    {
        this.enterpriseName = enterpriseName;
    }

    public String getEnterpriseName() 
    {
        return enterpriseName;
    }

    public void setCreditCode(String creditCode) 
    {
        this.creditCode = creditCode;
    }

    public String getCreditCode() 
    {
        return creditCode;
    }

    public void setCity(String city) 
    {
        this.city = city;
    }

    public String getCity() 
    {
        return city;
    }

    public void setCounty(String county) 
    {
        this.county = county;
    }

    public String getCounty() 
    {
        return county;
    }

    public void setEnterpriseNature(String enterpriseNature) 
    {
        this.enterpriseNature = enterpriseNature;
    }

    public String getEnterpriseNature() 
    {
        return enterpriseNature;
    }

    public void setLegalPerson(String legalPerson) 
    {
        this.legalPerson = legalPerson;
    }

    public String getLegalPerson() 
    {
        return legalPerson;
    }

    public void setIndustry(String industry) 
    {
        this.industry = industry;
    }

    public String getIndustry() 
    {
        return industry;
    }

    public void setMainProducts(String mainProducts) 
    {
        this.mainProducts = mainProducts;
    }

    public String getMainProducts() 
    {
        return mainProducts;
    }

    public void setAddress(String address) 
    {
        this.address = address;
    }

    public String getAddress() 
    {
        return address;
    }

    public void setDelFlag(String delFlag) 
    {
        this.delFlag = delFlag;
    }

    public String getDelFlag() 
    {
        return delFlag;
    }

    @Override
    public String toString() {
        return new ToStringBuilder(this,ToStringStyle.MULTI_LINE_STYLE)
            .append("enterpriseId", getEnterpriseId())
            .append("enterpriseName", getEnterpriseName())
            .append("creditCode", getCreditCode())
            .append("city", getCity())
            .append("county", getCounty())
            .append("enterpriseNature", getEnterpriseNature())
            .append("legalPerson", getLegalPerson())
            .append("industry", getIndustry())
            .append("mainProducts", getMainProducts())
            .append("address", getAddress())
            .append("delFlag", getDelFlag())
            .append("createBy", getCreateBy())
            .append("createTime", getCreateTime())
            .append("updateBy", getUpdateBy())
            .append("updateTime", getUpdateTime())
            .append("remark", getRemark())
            .toString();
    }
}

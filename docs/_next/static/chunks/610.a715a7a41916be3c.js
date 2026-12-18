"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[610],{1610:function(e,t,i){i.r(t),i.d(t,{OutputPass:function(){return s}});var r=i(2079),n=i(4451);let a={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class s extends n.w{constructor(){super(),this.uniforms=r.rDY.clone(a.uniforms),this.material=new r.FIo({name:a.name,uniforms:this.uniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.fsQuad=new n.T(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,i){this.uniforms.tDiffuse.value=i.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},r.epp.getTransfer(this._outputColorSpace)===r.j17&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===r.EoG?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===r.CdI?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===r.YGz?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===r.LY2?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===r.Bgp?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===r.ORg&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),!0===this.renderToScreen?e.setRenderTarget(null):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil)),this.fsQuad.render(e)}dispose(){this.material.dispose(),this.fsQuad.dispose()}}},4451:function(e,t,i){i.d(t,{T:function(){return l},w:function(){return n}});var r=i(2079);class n{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}let a=new r.iKG(-1,1,1,-1,0,1);class s extends r.u9r{constructor(){super(),this.setAttribute("position",new r.a$l([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new r.a$l([0,2,0,0,2,0],2))}}let o=new s;class l{constructor(e){this._mesh=new r.Kj0(o,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,a)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}}}]);
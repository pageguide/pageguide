// Generated from pinned upstream source. See NOTICE.md and build-sources.mjs.
window.PageGuideTransformersData = {
  "repository": "huggingface/transformers",
  "tag": "v4.46.3",
  "revision": "052e652d6d53c2b26ffde87e039b723949a53493",
  "scope": "A source-backed example of PyTorch text generation with a Llama causal language model. The Trainer is a separate training branch. This is an authored, simplified map of selected code paths, not a runtime trace or the complete Transformers architecture.",
  "stages": [
    {
      "id": "load",
      "number": "01",
      "label": "Load and assemble",
      "color": "#87d8ed",
      "nodes": [
        1,
        2,
        3
      ]
    },
    {
      "id": "request",
      "number": "02",
      "label": "Run a request",
      "color": "#83d9b8",
      "nodes": [
        4,
        5,
        6
      ]
    },
    {
      "id": "model",
      "number": "03",
      "label": "Model execution",
      "color": "#c6a5ef",
      "nodes": [
        8,
        10,
        9
      ]
    },
    {
      "id": "output",
      "number": "04",
      "label": "Return output",
      "color": "#e8cb7d",
      "nodes": [
        7
      ]
    },
    {
      "id": "training",
      "number": "05",
      "label": "Training branch",
      "color": "#91bce9",
      "nodes": [
        11
      ]
    }
  ],
  "nodes": [
    {
      "id": 1,
      "label": "Task setup",
      "kind": "input",
      "color": "#c5a1ef",
      "file": "src/transformers/pipelines/__init__.py",
      "symbol": "pipeline",
      "note": "pipeline() selects task-compatible model classes, loads the model through infer_framework_load_model(), and builds a reusable task wrapper. For text generation, the task registry selects AutoModelForCausalLM. The related excerpts show the registry, loading helper, and wrapper construction rather than implying they are adjacent lines.",
      "excerpts": [
        {
          "label": "Pipeline factory",
          "start": 921,
          "end": 937,
          "focus": [
            925,
            926,
            927,
            928,
            929,
            930,
            931,
            932,
            933,
            934
          ],
          "file": "src/transformers/pipelines/__init__.py",
          "lines": [
            "",
            "    # Load the correct model if possible",
            "    # Infer the framework from the model if not already defined",
            "    if isinstance(model, str) or framework is None:",
            "        model_classes = {\"tf\": targeted_task[\"tf\"], \"pt\": targeted_task[\"pt\"]}",
            "        framework, model = infer_framework_load_model(",
            "            model,",
            "            model_classes=model_classes,",
            "            config=config,",
            "            framework=framework,",
            "            task=task,",
            "            **hub_kwargs,",
            "            **model_kwargs,",
            "        )",
            "",
            "    model_config = model.config",
            "    hub_kwargs[\"_commit_hash\"] = model.config._commit_hash"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/__init__.py#L921-L937"
        },
        {
          "label": "Task registry",
          "start": 298,
          "end": 304,
          "focus": [
            298,
            299,
            301
          ],
          "file": "src/transformers/pipelines/__init__.py",
          "lines": [
            "    \"text-generation\": {",
            "        \"impl\": TextGenerationPipeline,",
            "        \"tf\": (TFAutoModelForCausalLM,) if is_tf_available() else (),",
            "        \"pt\": (AutoModelForCausalLM,) if is_torch_available() else (),",
            "        \"default\": {\"model\": {\"pt\": (\"openai-community/gpt2\", \"607a30d\"), \"tf\": (\"openai-community/gpt2\", \"607a30d\")}},",
            "        \"type\": \"text\",",
            "    },"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/__init__.py#L298-L304"
        },
        {
          "label": "Loading helper",
          "file": "src/transformers/pipelines/base.py",
          "start": 287,
          "end": 293,
          "focus": [
            289
          ],
          "lines": [
            "",
            "            try:",
            "                model = model_class.from_pretrained(model, **kwargs)",
            "                if hasattr(model, \"eval\"):",
            "                    model = model.eval()",
            "                # Stop loading on the first successful load.",
            "                break"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/base.py#L287-L293"
        },
        {
          "label": "Build the wrapper",
          "start": 1146,
          "end": 1164,
          "focus": [
            1164
          ],
          "file": "src/transformers/pipelines/__init__.py",
          "lines": [
            "    if tokenizer is not None:",
            "        kwargs[\"tokenizer\"] = tokenizer",
            "",
            "    if feature_extractor is not None:",
            "        kwargs[\"feature_extractor\"] = feature_extractor",
            "",
            "    if torch_dtype is not None:",
            "        kwargs[\"torch_dtype\"] = torch_dtype",
            "",
            "    if image_processor is not None:",
            "        kwargs[\"image_processor\"] = image_processor",
            "",
            "    if device is not None:",
            "        kwargs[\"device\"] = device",
            "",
            "    if processor is not None:",
            "        kwargs[\"processor\"] = processor",
            "",
            "    return pipeline_class(model=model, framework=framework, task=task, **kwargs)"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/__init__.py#L1146-L1164"
        }
      ]
    },
    {
      "id": 2,
      "label": "Auto dispatch",
      "kind": "service",
      "color": "#80baf0",
      "file": "src/transformers/models/auto/auto_factory.py",
      "symbol": "_BaseAutoModelClass.from_pretrained",
      "note": "The Auto factory chooses a concrete model class from the configuration mapping, then calls that class’s from_pretrained(). This excerpt is the built-in mapping branch; custom remote-code dispatch is another branch above it.",
      "excerpts": [
        {
          "label": "Choose the model class",
          "start": 560,
          "end": 571,
          "focus": [
            562,
            563,
            564,
            565,
            566
          ],
          "file": "src/transformers/models/auto/auto_factory.py",
          "lines": [
            "                pretrained_model_name_or_path, *model_args, config=config, **hub_kwargs, **kwargs",
            "            )",
            "        elif type(config) in cls._model_mapping.keys():",
            "            model_class = _get_model_class(config, cls._model_mapping)",
            "            return model_class.from_pretrained(",
            "                pretrained_model_name_or_path, *model_args, config=config, **hub_kwargs, **kwargs",
            "            )",
            "        raise ValueError(",
            "            f\"Unrecognized configuration class {config.__class__} for this kind of AutoModel: {cls.__name__}.\\n\"",
            "            f\"Model type should be one of {', '.join(c.__name__ for c in cls._model_mapping.keys())}.\"",
            "        )",
            ""
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/models/auto/auto_factory.py#L560-L571"
        }
      ]
    },
    {
      "id": 3,
      "label": "Shared loading",
      "kind": "tool",
      "color": "#ebce70",
      "file": "src/transformers/modeling_utils.py",
      "symbol": "PreTrainedModel.from_pretrained",
      "note": "The shared loading method constructs the concrete model and loads its pretrained weights. These are two separate excerpts from the same large method; they are not a complete checkpoint loader.",
      "excerpts": [
        {
          "label": "Load pretrained weights",
          "start": 4218,
          "end": 4243,
          "focus": [
            4225,
            4226,
            4227,
            4228,
            4229,
            4230
          ],
          "file": "src/transformers/modeling_utils.py",
          "lines": [
            "            (",
            "                model,",
            "                missing_keys,",
            "                unexpected_keys,",
            "                mismatched_keys,",
            "                offload_index,",
            "                error_msgs,",
            "            ) = cls._load_pretrained_model(",
            "                model,",
            "                state_dict,",
            "                loaded_state_dict_keys,  # XXX: rename?",
            "                resolved_archive_file,",
            "                pretrained_model_name_or_path,",
            "                ignore_mismatched_sizes=ignore_mismatched_sizes,",
            "                sharded_metadata=sharded_metadata,",
            "                _fast_init=_fast_init,",
            "                low_cpu_mem_usage=low_cpu_mem_usage,",
            "                device_map=device_map,",
            "                offload_folder=offload_folder,",
            "                offload_state_dict=offload_state_dict,",
            "                dtype=torch_dtype,",
            "                hf_quantizer=hf_quantizer,",
            "                keep_in_fp32_modules=keep_in_fp32_modules,",
            "                gguf_path=gguf_path,",
            "                weights_only=weights_only,",
            "            )"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/modeling_utils.py#L4218-L4243"
        },
        {
          "label": "Construct the model",
          "start": 4089,
          "end": 4101,
          "focus": [
            4095,
            4096,
            4097
          ],
          "file": "src/transformers/modeling_utils.py",
          "lines": [
            "        config = copy.deepcopy(config)  # We do not want to modify the config inplace in from_pretrained.",
            "        if not getattr(config, \"_attn_implementation_autoset\", False):",
            "            config = cls._autoset_attn_implementation(",
            "                config, use_flash_attention_2=use_flash_attention_2, torch_dtype=torch_dtype, device_map=device_map",
            "            )",
            "",
            "        with ContextManagers(init_contexts):",
            "            # Let's make sure we don't run the init function of buffer modules",
            "            model = cls(config, *model_args, **model_kwargs)",
            "",
            "        # make sure we use the model's config since the __init__ call might have copied it",
            "        config = model.config",
            ""
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/modeling_utils.py#L4089-L4101"
        }
      ]
    },
    {
      "id": 4,
      "label": "Task lifecycle",
      "kind": "service",
      "color": "#e8ce76",
      "file": "src/transformers/pipelines/base.py",
      "symbol": "Pipeline.run_single",
      "note": "For a single request, the pipeline preprocesses input, forwards the resulting model inputs, then postprocesses the model output. The text-generation subclass provides the specific encoding, generation, and decoding implementations.",
      "excerpts": [
        {
          "label": "Single-request lifecycle",
          "start": 1301,
          "end": 1311,
          "focus": [
            1307,
            1308,
            1309,
            1310,
            1311
          ],
          "file": "src/transformers/pipelines/base.py",
          "lines": [
            "        else:",
            "            return self.run_single(inputs, preprocess_params, forward_params, postprocess_params)",
            "",
            "    def run_multi(self, inputs, preprocess_params, forward_params, postprocess_params):",
            "        return [self.run_single(item, preprocess_params, forward_params, postprocess_params) for item in inputs]",
            "",
            "    def run_single(self, inputs, preprocess_params, forward_params, postprocess_params):",
            "        model_inputs = self.preprocess(inputs, **preprocess_params)",
            "        model_outputs = self.forward(model_inputs, **forward_params)",
            "        outputs = self.postprocess(model_outputs, **postprocess_params)",
            "        return outputs"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/base.py#L1301-L1311"
        }
      ]
    },
    {
      "id": 5,
      "label": "Encode prompt",
      "kind": "input",
      "color": "#eea0cd",
      "file": "src/transformers/pipelines/text_generation.py",
      "symbol": "TextGenerationPipeline.preprocess",
      "note": "Preprocessing converts text into token IDs and other model inputs. Chat inputs use a chat template; plain text goes through the tokenizer. Token IDs are the numeric representation the model receives.",
      "excerpts": [
        {
          "label": "Tokenize text or chat",
          "start": 294,
          "end": 313,
          "focus": [
            301,
            302,
            303,
            304,
            305,
            306,
            307,
            308,
            309,
            310
          ],
          "file": "src/transformers/pipelines/text_generation.py",
          "lines": [
            "",
            "        if isinstance(prompt_text, Chat):",
            "            tokenizer_kwargs.pop(\"add_special_tokens\", None)  # ignore add_special_tokens on chats",
            "            # If the user passes a chat that ends in an assistant message, we treat it as a prefill by default",
            "            # because very few models support multiple separate, consecutive assistant messages",
            "            if continue_final_message is None:",
            "                continue_final_message = prompt_text.messages[-1][\"role\"] == \"assistant\"",
            "            inputs = self.tokenizer.apply_chat_template(",
            "                prompt_text.messages,",
            "                add_generation_prompt=not continue_final_message,",
            "                continue_final_message=continue_final_message,",
            "                return_dict=True,",
            "                return_tensors=self.framework,",
            "                **tokenizer_kwargs,",
            "            )",
            "        else:",
            "            inputs = self.tokenizer(prefix + prompt_text, return_tensors=self.framework, **tokenizer_kwargs)",
            "",
            "        inputs[\"prompt_text\"] = prompt_text",
            ""
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/text_generation.py#L294-L313"
        }
      ]
    },
    {
      "id": 6,
      "label": "Request generation",
      "kind": "service",
      "color": "#efb273",
      "file": "src/transformers/pipelines/text_generation.py",
      "symbol": "TextGenerationPipeline._forward",
      "note": "The generation pipeline passes input IDs, an attention mask, and generation settings into model.generate(). It then reshapes the returned token sequences for postprocessing.",
      "excerpts": [
        {
          "label": "Call model.generate",
          "start": 362,
          "end": 376,
          "focus": [
            366,
            367,
            368,
            370,
            371,
            372,
            373
          ],
          "file": "src/transformers/pipelines/text_generation.py",
          "lines": [
            "            )",
            "            if not has_min_new_tokens and \"min_length\" in generate_kwargs:",
            "                generate_kwargs[\"min_length\"] += prefix_length",
            "",
            "        # User-defined `generation_config` passed to the pipeline call take precedence",
            "        if \"generation_config\" not in generate_kwargs:",
            "            generate_kwargs[\"generation_config\"] = self.generation_config",
            "",
            "        generated_sequence = self.model.generate(input_ids=input_ids, attention_mask=attention_mask, **generate_kwargs)",
            "        out_b = generated_sequence.shape[0]",
            "        if self.framework == \"pt\":",
            "            generated_sequence = generated_sequence.reshape(in_b, out_b // in_b, *generated_sequence.shape[1:])",
            "        elif self.framework == \"tf\":",
            "            generated_sequence = tf.reshape(generated_sequence, (in_b, out_b // in_b, *generated_sequence.shape[1:]))",
            "        return {\"generated_sequence\": generated_sequence, \"input_ids\": input_ids, \"prompt_text\": prompt_text}"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/text_generation.py#L362-L376"
        }
      ]
    },
    {
      "id": 7,
      "label": "Decode result",
      "kind": "output",
      "color": "#c5a1ef",
      "file": "src/transformers/pipelines/text_generation.py",
      "symbol": "TextGenerationPipeline.postprocess",
      "note": "Postprocessing reads generated token IDs and decodes them back to text, unless the caller requested token IDs directly. The generation result reaches this method through the pipeline’s _forward/run_single lifecycle; generation does not directly call this method.",
      "excerpts": [
        {
          "label": "Decode the generated IDs",
          "start": 378,
          "end": 401,
          "focus": [
            385,
            386,
            387,
            388,
            391,
            392,
            393,
            394,
            395,
            396,
            397,
            398,
            399
          ],
          "file": "src/transformers/pipelines/text_generation.py",
          "lines": [
            "    def postprocess(",
            "        self,",
            "        model_outputs,",
            "        return_type=ReturnType.FULL_TEXT,",
            "        clean_up_tokenization_spaces=True,",
            "        continue_final_message=None,",
            "    ):",
            "        generated_sequence = model_outputs[\"generated_sequence\"][0]",
            "        input_ids = model_outputs[\"input_ids\"]",
            "        prompt_text = model_outputs[\"prompt_text\"]",
            "        generated_sequence = generated_sequence.numpy().tolist()",
            "        records = []",
            "        for sequence in generated_sequence:",
            "            if return_type == ReturnType.TENSORS:",
            "                record = {\"generated_token_ids\": sequence}",
            "            elif return_type in {ReturnType.NEW_TEXT, ReturnType.FULL_TEXT}:",
            "                # Decode text",
            "                text = self.tokenizer.decode(",
            "                    sequence,",
            "                    skip_special_tokens=True,",
            "                    clean_up_tokenization_spaces=clean_up_tokenization_spaces,",
            "                )",
            "",
            "                # Remove PADDING prompt of the sequence if XLNet or Transfo-XL model is used"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/pipelines/text_generation.py#L378-L401"
        }
      ]
    },
    {
      "id": 8,
      "label": "Generation loop",
      "kind": "service",
      "color": "#80baf0",
      "file": "src/transformers/generation/utils.py",
      "symbol": "GenerationMixin.generate / _sample",
      "note": "For greedy or sampling generation, generate() enters _sample(). Each iteration calls the model, reads next-token logits, chooses a token, and appends its ID. self(**model_inputs) uses PyTorch’s module-call machinery to reach the task head’s forward(); other generation strategies have different loops.",
      "excerpts": [
        {
          "label": "Model call and logits",
          "start": 3195,
          "end": 3223,
          "focus": [
            3206,
            3219,
            3220,
            3223
          ],
          "file": "src/transformers/generation/utils.py",
          "lines": [
            "        while self._has_unfinished_sequences(",
            "            this_peer_finished, synced_gpus, device=input_ids.device, cur_len=cur_len, max_length=max_length",
            "        ):",
            "            # prepare model inputs",
            "            model_inputs = self.prepare_inputs_for_generation(input_ids, **model_kwargs)",
            "",
            "            # prepare variable output controls (note: some models won't accept all output controls)",
            "            model_inputs.update({\"output_attentions\": output_attentions} if output_attentions else {})",
            "            model_inputs.update({\"output_hidden_states\": output_hidden_states} if output_hidden_states else {})",
            "",
            "            # forward pass to get next token",
            "            outputs = self(**model_inputs, return_dict=True)",
            "",
            "            # synced_gpus: don't waste resources running the code we don't need; kwargs must be updated before skipping",
            "            model_kwargs = self._update_model_kwargs_for_generation(",
            "                outputs,",
            "                model_kwargs,",
            "                is_encoder_decoder=self.config.is_encoder_decoder,",
            "            )",
            "            if synced_gpus and this_peer_finished:",
            "                continue",
            "",
            "            # Clone is needed to avoid keeping a hanging ref to outputs.logits which may be very large for first iteration",
            "            # (the clone itself is always small)",
            "            next_token_logits = outputs.logits.clone()[:, -1, :].float()",
            "            next_token_logits = next_token_logits.to(input_ids.device)",
            "",
            "            # pre-process distribution",
            "            next_token_scores = logits_processor(input_ids, next_token_logits)"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/generation/utils.py#L3195-L3223"
        },
        {
          "label": "Choose and append a token",
          "start": 3243,
          "end": 3263,
          "focus": [
            3245,
            3249,
            3251,
            3258
          ],
          "file": "src/transformers/generation/utils.py",
          "lines": [
            "                    )",
            "",
            "            # token selection",
            "            if do_sample:",
            "                probs = nn.functional.softmax(next_token_scores, dim=-1)",
            "                # TODO (joao): this OP throws \"skipping cudagraphs due to ['incompatible ops']\", find solution",
            "                next_tokens = torch.multinomial(probs, num_samples=1).squeeze(1)",
            "            else:",
            "                next_tokens = torch.argmax(next_token_scores, dim=-1)",
            "",
            "            # finished sentences should have their next token be a padding token",
            "            if has_eos_stopping_criteria:",
            "                next_tokens = next_tokens * unfinished_sequences + pad_token_id * (1 - unfinished_sequences)",
            "",
            "            # update generated ids, model inputs, and length for next step",
            "            input_ids = torch.cat([input_ids, next_tokens[:, None]], dim=-1)",
            "            if streamer is not None:",
            "                streamer.put(next_tokens.cpu())",
            "",
            "            unfinished_sequences = unfinished_sequences & ~stopping_criteria(input_ids, scores)",
            "            this_peer_finished = unfinished_sequences.max() == 0"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/generation/utils.py#L3243-L3263"
        },
        {
          "label": "Enter the sampling loop",
          "start": 2213,
          "end": 2227,
          "focus": [
            2214,
            2215,
            2216,
            2217,
            2218,
            2219,
            2220,
            2221,
            2222,
            2223
          ],
          "file": "src/transformers/generation/utils.py",
          "lines": [
            "",
            "            # 12. run sample (it degenerates to greedy search when `generation_config.do_sample=False`)",
            "            result = self._sample(",
            "                input_ids,",
            "                logits_processor=prepared_logits_processor,",
            "                stopping_criteria=prepared_stopping_criteria,",
            "                generation_config=generation_config,",
            "                synced_gpus=synced_gpus,",
            "                streamer=streamer,",
            "                **model_kwargs,",
            "            )",
            "",
            "        elif generation_mode in (GenerationMode.BEAM_SAMPLE, GenerationMode.BEAM_SEARCH):",
            "            # 11. prepare beam search scorer",
            "            beam_scorer = BeamSearchScorer("
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/generation/utils.py#L2213-L2227"
        }
      ]
    },
    {
      "id": 9,
      "label": "Llama backbone",
      "kind": "process",
      "color": "#83dba0",
      "file": "src/transformers/models/llama/modeling_llama.py",
      "symbol": "LlamaModel.forward",
      "note": "The backbone runs the decoder layers, updates the hidden states, and applies the final normalization. It returns hidden states to the task head; the head, not the backbone, projects them into vocabulary logits.",
      "excerpts": [
        {
          "label": "Run decoder layers",
          "start": 928,
          "end": 965,
          "focus": [
            928,
            945,
            946,
            947,
            948,
            949,
            950,
            951,
            952,
            953,
            954,
            955,
            956,
            964
          ],
          "file": "src/transformers/models/llama/modeling_llama.py",
          "lines": [
            "        for decoder_layer in self.layers:",
            "            if output_hidden_states:",
            "                all_hidden_states += (hidden_states,)",
            "",
            "            if self.gradient_checkpointing and self.training:",
            "                layer_outputs = self._gradient_checkpointing_func(",
            "                    decoder_layer.__call__,",
            "                    hidden_states,",
            "                    causal_mask,",
            "                    position_ids,",
            "                    past_key_values,",
            "                    output_attentions,",
            "                    use_cache,",
            "                    cache_position,",
            "                    position_embeddings,",
            "                )",
            "            else:",
            "                layer_outputs = decoder_layer(",
            "                    hidden_states,",
            "                    attention_mask=causal_mask,",
            "                    position_ids=position_ids,",
            "                    past_key_value=past_key_values,",
            "                    output_attentions=output_attentions,",
            "                    use_cache=use_cache,",
            "                    cache_position=cache_position,",
            "                    position_embeddings=position_embeddings,",
            "                )",
            "",
            "            hidden_states = layer_outputs[0]",
            "",
            "            if use_cache:",
            "                next_decoder_cache = layer_outputs[2 if output_attentions else 1]",
            "",
            "            if output_attentions:",
            "                all_self_attns += (layer_outputs[1],)",
            "",
            "        hidden_states = self.norm(hidden_states)",
            ""
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/models/llama/modeling_llama.py#L928-L965"
        },
        {
          "label": "Return hidden states",
          "start": 964,
          "end": 980,
          "focus": [
            964,
            976,
            977,
            978,
            979,
            980
          ],
          "file": "src/transformers/models/llama/modeling_llama.py",
          "lines": [
            "        hidden_states = self.norm(hidden_states)",
            "",
            "        # add hidden states from the last decoder layer",
            "        if output_hidden_states:",
            "            all_hidden_states += (hidden_states,)",
            "",
            "        next_cache = next_decoder_cache if use_cache else None",
            "        if return_legacy_cache:",
            "            next_cache = next_cache.to_legacy_cache()",
            "",
            "        if not return_dict:",
            "            return tuple(v for v in [hidden_states, next_cache, all_hidden_states, all_self_attns] if v is not None)",
            "        return BaseModelOutputWithPast(",
            "            last_hidden_state=hidden_states,",
            "            past_key_values=next_cache,",
            "            hidden_states=all_hidden_states,",
            "            attentions=all_self_attns,"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/models/llama/modeling_llama.py#L964-L980"
        }
      ]
    },
    {
      "id": 10,
      "label": "Llama task head",
      "kind": "process",
      "color": "#e8ce76",
      "file": "src/transformers/models/llama/modeling_llama.py",
      "symbol": "LlamaForCausalLM.forward",
      "note": "The causal language-model head calls the Llama backbone, then applies lm_head to its hidden states to produce vocabulary logits. With labels, it also computes loss, so the same head can be used for training.",
      "excerpts": [
        {
          "label": "Backbone, logits, and loss",
          "start": 1189,
          "end": 1226,
          "focus": [
            1190,
            1203,
            1210,
            1213,
            1214,
            1215,
            1220,
            1221,
            1222
          ],
          "file": "src/transformers/models/llama/modeling_llama.py",
          "lines": [
            "        # decoder outputs consists of (dec_features, layer_state, dec_hidden, dec_attn)",
            "        outputs = self.model(",
            "            input_ids=input_ids,",
            "            attention_mask=attention_mask,",
            "            position_ids=position_ids,",
            "            past_key_values=past_key_values,",
            "            inputs_embeds=inputs_embeds,",
            "            use_cache=use_cache,",
            "            output_attentions=output_attentions,",
            "            output_hidden_states=output_hidden_states,",
            "            return_dict=return_dict,",
            "            cache_position=cache_position,",
            "        )",
            "",
            "        hidden_states = outputs[0]",
            "        if self.config.pretraining_tp > 1:",
            "            lm_head_slices = self.lm_head.weight.split(self.vocab_size // self.config.pretraining_tp, dim=0)",
            "            logits = [F.linear(hidden_states, lm_head_slices[i]) for i in range(self.config.pretraining_tp)]",
            "            logits = torch.cat(logits, dim=-1)",
            "        else:",
            "            # Only compute necessary logits, and do not upcast them to float if we are not computing the loss",
            "            logits = self.lm_head(hidden_states[:, -num_logits_to_keep:, :])",
            "",
            "        loss = None",
            "        if labels is not None:",
            "            loss = self.loss_function(logits=logits, labels=labels, vocab_size=self.config.vocab_size, **loss_kwargs)",
            "",
            "        if not return_dict:",
            "            output = (logits,) + outputs[1:]",
            "            return (loss,) + output if loss is not None else output",
            "",
            "        return CausalLMOutputWithPast(",
            "            loss=loss,",
            "            logits=logits,",
            "            past_key_values=outputs.past_key_values,",
            "            hidden_states=outputs.hidden_states,",
            "            attentions=outputs.attentions,",
            "        )"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/models/llama/modeling_llama.py#L1189-L1226"
        }
      ]
    },
    {
      "id": 11,
      "label": "Trainer",
      "kind": "service",
      "color": "#eea0cd",
      "file": "src/transformers/trainer.py",
      "symbol": "Trainer.training_step / compute_loss",
      "note": "Trainer prepares a batch, computes a loss by calling the supplied model, and backpropagates. When that model is LlamaForCausalLM, the call reaches the same task head shown here. This is a separate training path, not a required stage of inference.",
      "excerpts": [
        {
          "label": "Call the supplied model",
          "start": 3618,
          "end": 3640,
          "focus": [
            3618,
            3633
          ],
          "file": "src/transformers/trainer.py",
          "lines": [
            "    def compute_loss(self, model, inputs, return_outputs=False, num_items_in_batch=None):",
            "        \"\"\"",
            "        How the loss is computed by Trainer. By default, all models return the loss in the first element.",
            "",
            "        Subclass and override for custom behavior.",
            "        \"\"\"",
            "        if (self.label_smoother is not None or self.compute_loss_func is not None) and \"labels\" in inputs:",
            "            labels = inputs.pop(\"labels\")",
            "        else:",
            "            labels = None",
            "        if self.model_accepts_loss_kwargs:",
            "            loss_kwargs = {}",
            "            if num_items_in_batch is not None:",
            "                loss_kwargs[\"num_items_in_batch\"] = num_items_in_batch",
            "            inputs = {**inputs, **loss_kwargs}",
            "        outputs = model(**inputs)",
            "        # Save past state if it exists",
            "        # TODO: this needs to be fixed and made cleaner later.",
            "        if self.args.past_index >= 0:",
            "            self._past = outputs[self.args.past_index]",
            "",
            "        if labels is not None:",
            "            unwrapped_model = self.accelerator.unwrap_model(model)"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/trainer.py#L3618-L3640"
        },
        {
          "label": "Prepare inputs and compute loss",
          "start": 3573,
          "end": 3582,
          "focus": [
            3573,
            3578,
            3579
          ],
          "file": "src/transformers/trainer.py",
          "lines": [
            "        inputs = self._prepare_inputs(inputs)",
            "        if is_sagemaker_mp_enabled():",
            "            loss_mb = smp_forward_backward(model, inputs, self.args.gradient_accumulation_steps)",
            "            return loss_mb.reduce_mean().detach().to(self.args.device)",
            "",
            "        with self.compute_loss_context_manager():",
            "            loss = self.compute_loss(model, inputs, num_items_in_batch=num_items_in_batch)",
            "",
            "        del inputs",
            "        if ("
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/trainer.py#L3573-L3582"
        },
        {
          "label": "Backpropagate the loss",
          "start": 3605,
          "end": 3615,
          "focus": [
            3608,
            3611,
            3612
          ],
          "file": "src/transformers/trainer.py",
          "lines": [
            "        if self.args.n_gpu > 1:",
            "            loss = loss.mean()  # mean() to average on multi-gpu parallel training",
            "",
            "        if self.use_apex:",
            "            with amp.scale_loss(loss, self.optimizer) as scaled_loss:",
            "                scaled_loss.backward()",
            "        else:",
            "            self.accelerator.backward(loss, **kwargs)",
            "            # Finally we need to normalize the loss for reporting",
            "            if num_items_in_batch is None:",
            "                return loss.detach() / self.args.gradient_accumulation_steps"
          ],
          "url": "https://github.com/huggingface/transformers/blob/052e652d6d53c2b26ffde87e039b723949a53493/src/transformers/trainer.py#L3605-L3615"
        }
      ]
    }
  ],
  "edges": [
    {
      "from": 1,
      "to": 2,
      "label": "selects factory"
    },
    {
      "from": 2,
      "to": 3,
      "label": "delegates loading"
    },
    {
      "from": 1,
      "to": 4,
      "label": "builds wrapper"
    },
    {
      "from": 4,
      "to": 5,
      "label": "preprocesses input"
    },
    {
      "from": 5,
      "to": 6,
      "label": "supplies tensors"
    },
    {
      "from": 6,
      "to": 8,
      "label": "calls generate"
    },
    {
      "from": 8,
      "to": 10,
      "label": "calls forward"
    },
    {
      "from": 10,
      "to": 9,
      "label": "runs backbone"
    },
    {
      "from": 9,
      "to": 10,
      "label": "returns states"
    },
    {
      "from": 10,
      "to": 8,
      "label": "supplies logits"
    },
    {
      "from": 8,
      "to": 7,
      "label": "returns IDs"
    },
    {
      "from": 4,
      "to": 7,
      "label": "postprocesses output"
    },
    {
      "from": 7,
      "to": 4,
      "label": "returns text"
    },
    {
      "from": 11,
      "to": 10,
      "label": "calls model"
    }
  ],
  "license": "Apache-2.0",
  "fileHashes": {
    "src/transformers/generation/utils.py": "24e719be0942a06f1956cadd469a100a455012ea6f808cca894a3e94edb06bf3",
    "src/transformers/modeling_utils.py": "118bd75838e78b19a55accddcf0a913386d822e812c215d50da99c3d0e91d3da",
    "src/transformers/models/auto/auto_factory.py": "c017394b364a5750b1c91dd1ce8712f55af89021c2a8cd17053aad8698e781bd",
    "src/transformers/models/llama/modeling_llama.py": "733e7625fec5abcfa416ab9b866cb91875d41007f2e31c3e90d2ae0111ae98f7",
    "src/transformers/pipelines/__init__.py": "c9eb9b8607c1d1ffae6c3e5c43113df2041b29cd589bc5f07beaaa3b871fd473",
    "src/transformers/pipelines/base.py": "3844bf319503ce11aa993662dbb5f16809b34f2d44207083b62343f5f3fd7d81",
    "src/transformers/pipelines/text_generation.py": "bfbc9082d9b152561687e467b709fcb2a455035ec4aef4987f0e4bdaa2fa63a4",
    "src/transformers/trainer.py": "2b9e4c9dc063eef4f1a5a6e03eab98d513fe16257003f84af0b5081fd4bd12e4"
  },
  "copyrightHeaders": {
    "src/transformers/generation/utils.py": "# coding=utf-8\n# Copyright 2020 The Google AI Language Team Authors, Facebook AI Research authors and The HuggingFace Inc. team.\n# Copyright (c) 2020, NVIDIA CORPORATION.  All rights reserved.\n#\n# Licensed under the Apache License, Version 2.0 (the \"License\");\n# you may not use this file except in compliance with the License.\n# You may obtain a copy of the License at\n#\n#     http://www.apache.org/licenses/LICENSE-2.0\n#\n# Unless required by applicable law or agreed to in writing, software\n# distributed under the License is distributed on an \"AS IS\" BASIS,\n# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n# See the License for the specific language governing permissions and\n# limitations under the License.",
    "src/transformers/modeling_utils.py": "# coding=utf-8\n# Copyright 2018 The Google AI Language Team Authors, Facebook AI Research authors and The HuggingFace Inc. team.\n# Copyright (c) 2018, NVIDIA CORPORATION.  All rights reserved.\n#\n# Licensed under the Apache License, Version 2.0 (the \"License\");\n# you may not use this file except in compliance with the License.\n# You may obtain a copy of the License at\n#\n#     http://www.apache.org/licenses/LICENSE-2.0\n#\n# Unless required by applicable law or agreed to in writing, software\n# distributed under the License is distributed on an \"AS IS\" BASIS,\n# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n# See the License for the specific language governing permissions and\n# limitations under the License.",
    "src/transformers/models/auto/auto_factory.py": "# coding=utf-8\n# Copyright 2021 The HuggingFace Inc. team.\n#\n# Licensed under the Apache License, Version 2.0 (the \"License\");\n# you may not use this file except in compliance with the License.\n# You may obtain a copy of the License at\n#\n#     http://www.apache.org/licenses/LICENSE-2.0\n#\n# Unless required by applicable law or agreed to in writing, software\n# distributed under the License is distributed on an \"AS IS\" BASIS,\n# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n# See the License for the specific language governing permissions and\n# limitations under the License.",
    "src/transformers/models/llama/modeling_llama.py": "# coding=utf-8\n# Copyright 2022 EleutherAI and the HuggingFace Inc. team. All rights reserved.\n#\n# This code is based on EleutherAI's GPT-NeoX library and the GPT-NeoX\n# and OPT implementations in this library. It has been modified from its\n# original forms to accommodate minor architectural differences compared\n# to GPT-NeoX and OPT used by the Meta AI team that trained the model.\n#\n# Licensed under the Apache License, Version 2.0 (the \"License\");\n# you may not use this file except in compliance with the License.\n# You may obtain a copy of the License at\n#\n#     http://www.apache.org/licenses/LICENSE-2.0\n#\n# Unless required by applicable law or agreed to in writing, software\n# distributed under the License is distributed on an \"AS IS\" BASIS,\n# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n# See the License for the specific language governing permissions and\n# limitations under the License.",
    "src/transformers/pipelines/__init__.py": "# coding=utf-8\n# Copyright 2018 The HuggingFace Inc. team.\n#\n# Licensed under the Apache License, Version 2.0 (the \"License\");\n# you may not use this file except in compliance with the License.\n# You may obtain a copy of the License at\n#\n#     http://www.apache.org/licenses/LICENSE-2.0\n#\n# Unless required by applicable law or agreed to in writing, software\n# distributed under the License is distributed on an \"AS IS\" BASIS,\n# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n# See the License for the specific language governing permissions and\n# limitations under the License.",
    "src/transformers/pipelines/base.py": "# coding=utf-8\n# Copyright 2018 The HuggingFace Inc. team.\n#\n# Licensed under the Apache License, Version 2.0 (the \"License\");\n# you may not use this file except in compliance with the License.\n# You may obtain a copy of the License at\n#\n#     http://www.apache.org/licenses/LICENSE-2.0\n#\n# Unless required by applicable law or agreed to in writing, software\n# distributed under the License is distributed on an \"AS IS\" BASIS,\n# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n# See the License for the specific language governing permissions and\n# limitations under the License.",
    "src/transformers/pipelines/text_generation.py": "",
    "src/transformers/trainer.py": "# coding=utf-8\n# Copyright 2020-present the HuggingFace Inc. team.\n#\n# Licensed under the Apache License, Version 2.0 (the \"License\");\n# you may not use this file except in compliance with the License.\n# You may obtain a copy of the License at\n#\n#     http://www.apache.org/licenses/LICENSE-2.0\n#\n# Unless required by applicable law or agreed to in writing, software\n# distributed under the License is distributed on an \"AS IS\" BASIS,\n# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n# See the License for the specific language governing permissions and\n# limitations under the License."
  }
};
